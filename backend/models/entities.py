from __future__ import annotations

import uuid
from datetime import date, datetime

from sqlalchemy import Boolean, Date, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from backend.database.db import Base


class TimestampMixin:
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)


class User(TimestampMixin, Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email: Mapped[str] = mapped_column(String(255), unique=True)
    name: Mapped[str] = mapped_column(String(255))

    farms: Mapped[list["Farm"]] = relationship(back_populates="user")


class Farm(TimestampMixin, Base):
    __tablename__ = "farms"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    name: Mapped[str] = mapped_column(String(255))
    location: Mapped[str | None] = mapped_column(String(255))
    farm_type: Mapped[str] = mapped_column(String(64), default="field")
    field_area_ha: Mapped[float] = mapped_column(Float, default=1.0)

    user: Mapped[User | None] = relationship(back_populates="farms")
    crops: Mapped[list["Crop"]] = relationship(back_populates="farm")
    soil_reports: Mapped[list["SoilReport"]] = relationship(back_populates="farm")
    timelines: Mapped[list["LifecycleTimeline"]] = relationship(back_populates="farm")
    daily_tasks: Mapped[list["DailyTask"]] = relationship(back_populates="farm")
    fertilizer_plans: Mapped[list["FertilizerPlan"]] = relationship(back_populates="farm")
    disease_reports: Mapped[list["DiseaseReport"]] = relationship(back_populates="farm")
    weather_logs: Mapped[list["WeatherLog"]] = relationship(back_populates="farm")
    notifications: Mapped[list["Notification"]] = relationship(back_populates="farm")


class Crop(TimestampMixin, Base):
    __tablename__ = "crops"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    farm_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("farms.id", ondelete="CASCADE"))
    crop_name: Mapped[str] = mapped_column(String(128))
    variety: Mapped[str | None] = mapped_column(String(128))
    sowing_date: Mapped[date | None] = mapped_column(Date)
    stage: Mapped[str] = mapped_column(String(64), default="planning")
    status: Mapped[str] = mapped_column(String(32), default="active")

    farm: Mapped[Farm] = relationship(back_populates="crops")
    harvest_predictions: Mapped[list["HarvestPrediction"]] = relationship(back_populates="crop")
    disease_reports: Mapped[list["DiseaseReport"]] = relationship(back_populates="crop")


class SoilReport(TimestampMixin, Base):
    __tablename__ = "soil_reports"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    farm_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("farms.id", ondelete="CASCADE"))
    report_text: Mapped[str] = mapped_column(Text, default="")
    file_name: Mapped[str | None] = mapped_column(String(255))
    npk_json: Mapped[dict] = mapped_column(JSONB, default=dict)
    ph: Mapped[float | None] = mapped_column(Float)
    organic_matter_pct: Mapped[float | None] = mapped_column(Float)

    farm: Mapped[Farm] = relationship(back_populates="soil_reports")


class LifecycleTimeline(TimestampMixin, Base):
    __tablename__ = "lifecycle_timelines"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    farm_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("farms.id", ondelete="CASCADE"))
    crop_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("crops.id", ondelete="SET NULL"))
    crop_name: Mapped[str] = mapped_column(String(128))
    start_date: Mapped[date] = mapped_column(Date)
    end_date: Mapped[date | None] = mapped_column(Date)
    timeline_json: Mapped[list] = mapped_column(JSONB, default=list)

    farm: Mapped[Farm] = relationship(back_populates="timelines")


class DailyTask(TimestampMixin, Base):
    __tablename__ = "daily_tasks"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    farm_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("farms.id", ondelete="CASCADE"))
    task_date: Mapped[date] = mapped_column(Date)
    title: Mapped[str] = mapped_column(String(512))
    details: Mapped[str] = mapped_column(Text, default="")
    priority: Mapped[str] = mapped_column(String(32), default="normal")
    completed: Mapped[bool] = mapped_column(Boolean, default=False)
    source: Mapped[str] = mapped_column(String(64), default="automation")
    recommendation_json: Mapped[dict] = mapped_column(JSONB, default=dict)

    farm: Mapped[Farm] = relationship(back_populates="daily_tasks")


class FertilizerPlan(TimestampMixin, Base):
    __tablename__ = "fertilizer_plan"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    farm_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("farms.id", ondelete="CASCADE"))
    crop_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("crops.id", ondelete="SET NULL"))
    crop_name: Mapped[str] = mapped_column(String(128))
    plan_json: Mapped[list] = mapped_column(JSONB, default=list)
    current_stage: Mapped[str] = mapped_column(String(64), default="planning")

    farm: Mapped[Farm] = relationship(back_populates="fertilizer_plans")


class DiseaseReport(TimestampMixin, Base):
    __tablename__ = "disease_reports"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    farm_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("farms.id", ondelete="CASCADE"))
    crop_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("crops.id", ondelete="SET NULL"))
    image_path: Mapped[str | None] = mapped_column(Text)
    yolo_predictions: Mapped[list] = mapped_column(JSONB, default=list)
    severity_score: Mapped[int] = mapped_column(Integer, default=0)
    disease_label: Mapped[str] = mapped_column(String(255))
    treatment_advice: Mapped[str] = mapped_column(Text, default="")
    explanation: Mapped[str] = mapped_column(Text, default="")

    farm: Mapped[Farm] = relationship(back_populates="disease_reports")
    crop: Mapped[Crop | None] = relationship(back_populates="disease_reports")


class WeatherLog(TimestampMixin, Base):
    __tablename__ = "weather_logs"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    farm_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("farms.id", ondelete="CASCADE"))
    location: Mapped[str] = mapped_column(String(255))
    payload_json: Mapped[dict] = mapped_column(JSONB, default=dict)
    logged_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)

    farm: Mapped[Farm] = relationship(back_populates="weather_logs")


class AutomationLog(TimestampMixin, Base):
    __tablename__ = "automation_logs"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    farm_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("farms.id", ondelete="CASCADE"))
    crop_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("crops.id", ondelete="SET NULL"))
    log_date: Mapped[date] = mapped_column(Date)
    lifecycle_stage: Mapped[str] = mapped_column(String(128), default="planning")
    reasoning: Mapped[str] = mapped_column(Text, default="")
    weather_json: Mapped[dict] = mapped_column(JSONB, default=dict)
    decisions_json: Mapped[dict] = mapped_column(JSONB, default=dict)


class TimelineTaskEvidence(TimestampMixin, Base):
    __tablename__ = "timeline_task_evidence"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    farm_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("farms.id", ondelete="CASCADE"))
    crop_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("crops.id", ondelete="SET NULL"))
    timeline_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("lifecycle_timelines.id", ondelete="SET NULL"))
    task_date: Mapped[date] = mapped_column(Date)
    task_title: Mapped[str] = mapped_column(String(255))
    evidence_image_path: Mapped[str | None] = mapped_column(Text)
    farmer_note: Mapped[str] = mapped_column(Text, default="")
    ai_verdict: Mapped[str] = mapped_column(String(32), default="pending")
    ai_feedback: Mapped[str] = mapped_column(Text, default="")
    confidence: Mapped[float] = mapped_column(Float, default=0)
    metadata_json: Mapped[dict] = mapped_column(JSONB, default=dict)


class Notification(TimestampMixin, Base):
    __tablename__ = "notifications"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    farm_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("farms.id", ondelete="CASCADE"))
    kind: Mapped[str] = mapped_column(String(64), default="task")
    title: Mapped[str] = mapped_column(String(512))
    body: Mapped[str] = mapped_column(Text, default="")
    voice_text: Mapped[str] = mapped_column(Text, default="")
    read_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    farm: Mapped[Farm] = relationship(back_populates="notifications")


class HarvestPrediction(TimestampMixin, Base):
    __tablename__ = "harvest_predictions"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    crop_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("crops.id", ondelete="CASCADE"))
    predicted_date: Mapped[date | None] = mapped_column(Date)
    confidence: Mapped[float] = mapped_column(Float, default=0)
    notes: Mapped[str] = mapped_column(Text, default="")

    crop: Mapped[Crop] = relationship(back_populates="harvest_predictions")
