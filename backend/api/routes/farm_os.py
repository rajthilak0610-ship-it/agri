from __future__ import annotations

from uuid import uuid4

from fastapi import APIRouter, Depends, File, Form, UploadFile
from sqlalchemy.orm import Session

from backend.agents.assistant_agent import AssistantAgent
from backend.agents.automation_agent import AutomationAgent
from backend.agents.crop_agent import CropIntelligenceAgent
from backend.agents.disease_agent import DiseaseDetectionAgent
from backend.agents.fertilizer_agent import FertilizerPlanningAgent
from backend.agents.lifecycle_agent import LifecyclePlanningAgent
from backend.api.deps import get_db
from backend.config import settings
from backend.schemas import (
    AssistantChatRequest,
    AutomationRequest,
    CropPredictionRequest,
    FertilizerPlanRequest,
    LifecycleGenerateRequest,
)
from backend.services import (
    AssistantService,
    AutomationService,
    CropService,
    DiseaseService,
    FertilizerService,
    LifecycleService,
    SoilService,
    TimelineTaskService,
    WeatherService,
)
from backend.services.crop_lifecycle_planner import CropLifecyclePlanner


router = APIRouter()


@router.get("/health")
def healthcheck():
    return {"status": "ok"}


@router.post("/soil/upload")
async def upload_soil_report(
    file: UploadFile = File(...),
    farm_name: str = Form("Demo Farm"),
    location: str = Form("Chennai"),
    farm_type: str = Form("field"),
    db: Session = Depends(get_db),
):
    settings.uploads_dir.mkdir(parents=True, exist_ok=True)
    saved_path = settings.uploads_dir / f"{uuid4()}-{file.filename}"
    saved_path.write_bytes(await file.read())

    soil_service = SoilService(db)
    extracted_text = soil_service.extract_text(saved_path)
    report = soil_service.create_soil_report(farm_name, location, farm_type, file.filename, extracted_text)
    return {
        "farm_id": str(report.farm_id),
        "soil_report_id": str(report.id),
        "extracted_text": extracted_text,
        "parsed_metrics": {
            "N": report.npk_json.get("N"),
            "P": report.npk_json.get("P"),
            "K": report.npk_json.get("K"),
            "ph": report.ph,
            "organic_matter_pct": report.organic_matter_pct,
        },
    }


@router.post("/crop/predict")
def predict_crop(payload: CropPredictionRequest, db: Session = Depends(get_db)):
    return CropIntelligenceAgent(CropService(db)).run(payload.model_dump())


@router.post("/fertilizer/plan")
def plan_fertilizer(payload: FertilizerPlanRequest, db: Session = Depends(get_db)):
    return FertilizerPlanningAgent(FertilizerService(db)).run(payload.model_dump())


@router.post("/disease/scan")
async def scan_disease(
    image: UploadFile = File(...),
    farm_name: str = Form("Demo Farm"),
    location: str = Form("Chennai"),
    crop_name: str = Form("Paddy"),
    db: Session = Depends(get_db),
):
    settings.uploads_dir.mkdir(parents=True, exist_ok=True)
    image_path = settings.uploads_dir / f"{uuid4()}-{image.filename}"
    image_path.write_bytes(await image.read())
    return DiseaseDetectionAgent(DiseaseService(db)).run(farm_name, location, crop_name, image_path)


@router.post("/lifecycle/generate")
def generate_lifecycle(payload: LifecycleGenerateRequest, db: Session = Depends(get_db)):
    return LifecyclePlanningAgent(LifecycleService(db)).run(payload.model_dump())


@router.post("/lifecycle/extended")
def generate_extended_lifecycle(
    crop_name: str = Form("Paddy"),
    soil_type: str = Form("loamy"),
    location: str = Form("Chennai"),
    field_size_ha: float = Form(2.5),
    season: str = Form("kharif"),
    planting_date: str = Form("2026-06-15"),
    db: Session = Depends(get_db),
):
    """
    Generate extended crop lifecycle timeline with daily tasks, irrigation, fertilizer, and risk management.
    
    Parameters:
    - crop_name: Paddy, Wheat, Maize, Sugarcane, Cotton
    - soil_type: sandy, loamy, clay, clayey_loam
    - location: City/region (Chennai, Delhi, Mumbai, Bangalore, Kolkata, etc.)
    - field_size_ha: Field size in hectares (default 2.5)
    - season: kharif, rabi, summer
    - planting_date: Start date in YYYY-MM-DD format
    
    Returns:
    {
        "crop": "crop_name",
        "location": "location",
        "soil_type": "soil_type",
        "season": "season",
        "planting_date": "YYYY-MM-DD",
        "total_days": integer,
        "expected_harvest_date": "YYYY-MM-DD",
        "field_size_ha": float,
        "water_requirement_mm": integer,
        "npk_requirement_kg_per_ha": {"N": int, "P": int, "K": int},
        "estimated_yield_tons_per_ha": float,
        "stages": [
            {
                "stage": "Stage Name",
                "stage_number": 1,
                "start_day": 0,
                "end_day": 20,
                "daily_tasks": [
                    {
                        "day": 1,
                        "task_name": "Task description",
                        "farmer_action": "Detailed action steps",
                        "expected_crop_condition": "What to expect",
                        "irrigation_advice": "Watering schedule",
                        "fertilizer_advice": "Fertilizer details",
                        "risk_warnings": ["Pest 1", "Disease 1"],
                        "date": "YYYY-MM-DD"
                    }
                ]
            }
        ]
    }
    """
    planner = CropLifecyclePlanner(
        crop_name=crop_name,
        soil_type=soil_type,
        location=location,
        field_size_ha=field_size_ha,
        season=season,
        planting_date=planting_date,
    )
    return planner.generate_timeline()


@router.get("/timeline/today")
def timeline_today(
    farm_name: str = "Demo Farm",
    farmer_id: str | None = None,
    db: Session = Depends(get_db)
):
    # If farmer_id is provided, we could find the user's specific farm.
    # For now, we fallback to the farm_name logic or use the farmer_id as a hint.
    return LifecycleService(db).get_today(farm_name)


@router.post("/timeline/infer-current")
async def infer_current_timeline(
    farm_name: str = Form("Demo Farm"),
    location: str = Form("Chennai"),
    crop_name: str = Form("Paddy"),
    farm_type: str = Form("field"),
    field_summary: str = Form(""),
    image: UploadFile | None = File(None),
    db: Session = Depends(get_db),
):
    payload = {
        "farm_name": farm_name,
        "location": location,
        "crop_name": crop_name,
        "farm_type": farm_type,
        "field_summary": field_summary,
    }
    if image is not None:
        settings.uploads_dir.mkdir(parents=True, exist_ok=True)
        image_path = settings.uploads_dir / f"{uuid4()}-{image.filename}"
        image_path.write_bytes(await image.read())
        payload["field_summary"] = f"{field_summary} Uploaded image: {image.filename}".strip()
    return LifecycleService(db).generate_from_current_state(payload)


@router.post("/timeline/task/submit")
async def submit_timeline_task(
    image: UploadFile = File(...),
    farm_name: str = Form("Demo Farm"),
    location: str = Form("Chennai"),
    crop_name: str = Form("Paddy"),
    task_title: str = Form(...),
    task_date: str = Form(""),
    farmer_note: str = Form(""),
    db: Session = Depends(get_db),
):
    settings.uploads_dir.mkdir(parents=True, exist_ok=True)
    image_path = settings.uploads_dir / f"{uuid4()}-{image.filename}"
    image_path.write_bytes(await image.read())
    return TimelineTaskService(db).submit_evidence(
        farm_name=farm_name,
        location=location,
        crop_name=crop_name,
        task_title=task_title,
        task_date=task_date or None,
        farmer_note=farmer_note,
        image_path=image_path,
    )


@router.post("/automation/daily")
def automation_daily(payload: AutomationRequest, db: Session = Depends(get_db)):
    return AutomationAgent(AutomationService(db)).run(payload.model_dump())


@router.get("/automation/status")
def automation_status(farm_name: str = "Demo Farm", db: Session = Depends(get_db)):
    return AutomationService(db).status(farm_name)


@router.post("/assistant/chat")
def assistant_chat(payload: AssistantChatRequest, db: Session = Depends(get_db)):
    return AssistantAgent(AssistantService(db)).run(payload.model_dump())


@router.get("/dashboard/overview")
def dashboard_overview(farm_name: str = "Demo Farm", db: Session = Depends(get_db)):
    return AutomationService(db).latest_dashboard_snapshot(farm_name)


@router.get("/weather")
def weather(location: str):
    return WeatherService().fetch_live_weather(location)


@router.get("/notifications")
def notifications(farm_name: str = "Demo Farm", db: Session = Depends(get_db)):
    snapshot = AutomationService(db).latest_dashboard_snapshot(farm_name)
    return {"alerts": [item["title"] for item in snapshot["notifications"]], "items": snapshot["notifications"]}


@router.post("/crops/recommend")
def crops_compat(payload: CropPredictionRequest, db: Session = Depends(get_db)):
    return predict_crop(payload, db)


@router.post("/fertilizer/plan")
def fertilizer_compat(payload: FertilizerPlanRequest, db: Session = Depends(get_db)):
    return plan_fertilizer(payload, db)


@router.post("/lifecycle")
def lifecycle_compat(payload: LifecycleGenerateRequest, db: Session = Depends(get_db)):
    return generate_lifecycle(payload, db)


@router.post("/automation/daily")
def automation_compat(payload: AutomationRequest, db: Session = Depends(get_db)):
    return automation_daily(payload, db)


@router.post("/disease/scan")
async def disease_compat(
    image: UploadFile = File(...),
    note: str = Form(""),
    db: Session = Depends(get_db),
):
    return await scan_disease(image=image, farm_name="Demo Farm", location="Chennai", crop_name=note or "Paddy", db=db)


@router.post("/analyze")
async def analyze_compat(
    image: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    result = await scan_disease(image=image, farm_name="Demo Farm", location="Chennai", crop_name="Paddy", db=db)
    return {"count": result["count"], "predictions": result["predictions"]}
