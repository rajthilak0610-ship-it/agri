from __future__ import annotations
from uuid import uuid4
from fastapi import APIRouter, Depends, File, Form, UploadFile
from sqlalchemy.orm import Session
from pydantic import BaseModel
from backend.api.deps import get_db
from backend.config import settings
from backend.agents.crop_timeline_agent import CropTimelineAgent
from backend.agents.disease_agent.agent import DiseaseDetectionAgent
from backend.services.disease_service import DiseaseService

router = APIRouter()

class GenerateTimelineRequest(BaseModel):
    crop_name: str
    soil_data: str
    location: str
    planting_date: str

@router.post("/timeline/generate")
async def generate_timeline(payload: GenerateTimelineRequest):
    """
    AI-driven timeline generation using CropTimelineAgent.
    """
    agent = CropTimelineAgent()
    return agent.generate_timeline(payload.crop_name, payload.soil_data, payload.location, payload.planting_date)

@router.post("/timeline/validate-photo")
async def validate_photo(
    image: UploadFile = File(...),
    stage: str = Form(...),
    task: str = Form(...)
):
    """
    AI-driven photo validation for crop tasks.
    """
    agent = CropTimelineAgent()
    image_data = await image.read()
    return agent.validate_photo(image_data, stage, task)

@router.post("/disease/predict")
async def disease_predict(
    image: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """
    Compatibility route for disease prediction.
    """
    settings.uploads_dir.mkdir(parents=True, exist_ok=True)
    image_path = settings.uploads_dir / f"{uuid4()}-{image.filename}"
    content = await image.read()
    image_path.write_bytes(content)
    
    agent = DiseaseDetectionAgent(DiseaseService(db))
    # Note: run() expects farm_name, location, crop_name, image_path
    return agent.run(farm_name="Demo Farm", location="Chennai", crop_name="Paddy", image_path=image_path)
