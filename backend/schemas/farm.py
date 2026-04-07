from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field


class CropPredictionRequest(BaseModel):
    farm_name: str = "Demo Farm"
    location: str = "Chennai"
    farm_type: str = "field"
    crop_name: str | None = None
    field_area_ha: float = 1.0
    soil_report_text: str = ""
    npk: dict[str, float] = Field(default_factory=dict)
    ph: float = 7.0
    rainfall_mm: float = 0.0


class FertilizerPlanRequest(BaseModel):
    farm_name: str = "Demo Farm"
    location: str = "Chennai"
    crop_name: str
    current_stage: str = "vegetative"
    area_ha: float = 1.0
    soil_npk: dict[str, float] = Field(default_factory=dict)
    weather_summary: str = ""


class LifecycleGenerateRequest(BaseModel):
    farm_name: str = "Demo Farm"
    location: str = "Chennai"
    farm_type: str = "field"
    crop_name: str = "Paddy"
    sowing_date: str | None = None
    duration_days: int = 120


class AutomationRequest(BaseModel):
    farm_name: str = "Demo Farm"
    location: str = "Chennai"
    crop_name: str = "Paddy"
    stage: str | None = None


class AssistantChatRequest(BaseModel):
    message: str
    farm_name: str = "Demo Farm"
    location: str = "Chennai"
    crop_name: str = "Paddy"


class TimelineTaskSubmitRequest(BaseModel):
    farm_name: str = "Demo Farm"
    location: str = "Chennai"
    crop_name: str = "Paddy"
    task_title: str
    task_date: str | None = None
    farmer_note: str = ""


class CurrentFieldAssessmentRequest(BaseModel):
    farm_name: str = "Demo Farm"
    location: str = "Chennai"
    crop_name: str = "Paddy"
    farm_type: str = "field"
    field_summary: str = ""


class SoilUploadResponse(BaseModel):
    farm_id: str
    soil_report_id: str
    extracted_text: str
    parsed_metrics: dict[str, Any]


class DiseaseScanResponse(BaseModel):
    plant_name: str
    disease_detection: str
    severity_score: int
    crop_health_score: int
    affected_area_explanation: str
    treatment: str
    prevention: str
    highlights: list[dict[str, Any]]
