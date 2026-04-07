from __future__ import annotations

from datetime import date, datetime, timedelta

from sqlalchemy.orm import Session

from backend.models import HarvestPrediction, LifecycleTimeline, TimelineTaskEvidence
from backend.services.farm_service import FarmService
from backend.services.knowledge import CROP_PROFILES
from backend.services.storage_service import StorageService


class LifecycleService:
    def __init__(self, db: Session):
        self.db = db
        self.farm_service = FarmService(db)
        self.storage_service = StorageService()

    @staticmethod
    def _build_timeline(start_date: date, crop_name: str, duration_days: int, offset_shift: int = 0) -> list[dict]:
        checkpoints = [
            (0, "Land preparation", ["Clear field", "Soil moisture check"], ["Field prepared"]),
            (3, "Seed selection", ["Pick certified seed", "Seed treatment"], ["Seed lot approved"]),
            (7, "Sowing", ["Sow field sections", "Record planting density"], ["Sowing completed"]),
            (14, "Irrigation stage 1", ["Inspect moisture", "Calibrate irrigation"], ["Uniform emergence"]),
            (21, "Fertilizer stage 1", ["Apply vegetative feed", "Scout weeds"], ["Canopy development"]),
            (35, "Pest inspection day", ["Scout disease", "Review pest traps"], ["Health checkpoint"]),
            (50, "Growth milestone", ["Shift nutrient ratio", "Maintain irrigation"], ["Flower initiation"]),
            (75, "Irrigation stage 2", ["Support yield stage", "Disease check"], ["Yield building"]),
            (duration_days - 10, "Pre-harvest planning", ["Reduce excess irrigation", "Prepare storage"], ["Harvest window ready"]),
            (duration_days, "Harvest and storage", ["Harvest crop", "Update storage plan"], ["Harvest completed"]),
        ]

        timeline = []
        for offset, title, tasks, milestones in checkpoints:
            effective_offset = max(0, offset - offset_shift)
            day = start_date + timedelta(days=effective_offset)
            timeline.append(
                {
                    "date": day.isoformat(),
                    "dayOffset": effective_offset,
                    "title": title,
                    "tasks": tasks,
                    "milestones": milestones,
                    "crop": crop_name,
                    "day": effective_offset,
                    "stage": title,
                    "task": tasks[0] if tasks else "",
                    "duration_days": duration_days,
                }
            )
        return timeline

    def _persist_timeline(self, farm_id, crop_id, crop_name: str, start_date: date, timeline: list[dict]) -> LifecycleTimeline:
        harvest_date = datetime.fromisoformat(timeline[-1]["date"]).date()
        record = LifecycleTimeline(
            farm_id=farm_id,
            crop_id=crop_id,
            crop_name=crop_name,
            start_date=start_date,
            end_date=harvest_date,
            timeline_json=timeline,
        )
        self.db.add(record)
        self.db.commit()
        self.db.refresh(record)
        return record

    def ensure_timeline(self, farm_name: str, location: str, farm_type: str, crop_name: str, sowing_date: date | None = None) -> LifecycleTimeline:
        farm, crop = self.farm_service.get_or_create_default_farm(
            farm_name=farm_name,
            location=location,
            farm_type=farm_type,
            crop_name=crop_name,
        )
        existing = (
            self.db.query(LifecycleTimeline)
            .filter(LifecycleTimeline.farm_id == farm.id, LifecycleTimeline.crop_name == crop_name)
            .order_by(LifecycleTimeline.created_at.desc())
            .first()
        )
        if existing:
            return existing

        start = sowing_date or crop.sowing_date or date.today()
        duration_days = CROP_PROFILES.get(crop_name.strip().lower(), {}).get("duration_days", 120)
        timeline = self._build_timeline(start, crop_name, duration_days)
        if crop:
            crop.sowing_date = start
            crop.stage = "scheduled"
            self.db.commit()
        return self._persist_timeline(farm.id, crop.id if crop else None, crop_name, start, timeline)

    def generate(self, payload: dict) -> dict:
        sowing_date = (
            datetime.fromisoformat(payload["sowing_date"]).date()
            if payload.get("sowing_date")
            else date.today()
        )
        crop_key = payload["crop_name"].strip().lower()
        duration_days = payload["duration_days"] or CROP_PROFILES.get(crop_key, {}).get("duration_days", 120)

        farm, crop = self.farm_service.get_or_create_default_farm(
            farm_name=payload["farm_name"],
            location=payload["location"],
            farm_type=payload["farm_type"],
            crop_name=payload["crop_name"],
        )
        if crop:
            crop.sowing_date = sowing_date
            crop.stage = "scheduled"
            self.db.commit()

        timeline = self._build_timeline(sowing_date, payload["crop_name"], duration_days)
        record = self._persist_timeline(farm.id, crop.id if crop else None, payload["crop_name"], sowing_date, timeline)

        if crop:
            prediction = HarvestPrediction(
                crop_id=crop.id,
                predicted_date=datetime.fromisoformat(timeline[-1]["date"]).date(),
                confidence=86.0,
                notes="Lifecycle-based prediction generated from crop duration profile.",
            )
            self.db.add(prediction)
            self.db.commit()

        return self._timeline_payload(record, payload["location"])

    def generate_from_current_state(self, payload: dict) -> dict:
        farm, crop = self.farm_service.get_or_create_default_farm(
            farm_name=payload["farm_name"],
            location=payload["location"],
            farm_type=payload["farm_type"],
            crop_name=payload["crop_name"],
        )
        inferred_stage = "Growth milestone"
        summary = (payload.get("field_summary") or "").lower()
        if "flower" in summary:
            inferred_stage = "Growth milestone"
        elif "seed" in summary or "nursery" in summary:
            inferred_stage = "Seed selection"
        elif "fruit" in summary or "grain" in summary:
            inferred_stage = "Irrigation stage 2"

        duration_days = CROP_PROFILES.get(payload["crop_name"].strip().lower(), {}).get("duration_days", 120)
        stage_offset_map = {
            "Seed selection": 3,
            "Growth milestone": 50,
            "Irrigation stage 2": 75,
        }
        offset_shift = stage_offset_map.get(inferred_stage, 0)
        start_date = date.today()
        timeline = self._build_timeline(start_date, payload["crop_name"], duration_days, offset_shift=offset_shift)
        if crop:
            crop.stage = inferred_stage.lower()
            self.db.commit()
        record = self._persist_timeline(farm.id, crop.id if crop else None, payload["crop_name"], start_date, timeline)
        response = self._timeline_payload(record, payload["location"])
        response["inferredStage"] = inferred_stage
        response["fieldAssessment"] = payload.get("field_summary", "")
        return response

    def _timeline_payload(self, timeline: LifecycleTimeline, location: str) -> dict:
        nearby_storage = self.storage_service.lookup_nearby_storage(location)
        duration = timeline.timeline_json[-1].get("dayOffset", 120) if timeline.timeline_json else 120
        return {
            "timelineId": str(timeline.id),
            "days": timeline.timeline_json,
            "timeline": timeline.timeline_json,
            "total_duration_days": duration,
            "harvestPrediction": {"estimatedDate": timeline.end_date.isoformat() if timeline.end_date else None, "confidence": 86},
            "storageRecommendation": "Dry produce to safe storage moisture, grade the lot, and store in ventilated conditions.",
            "nearbyStorage": nearby_storage,
        }

    def get_today(self, farm_name: str) -> dict:
        farm, _ = self.farm_service.get_or_create_default_farm(farm_name, "Chennai", "field")
        timeline = (
            self.db.query(LifecycleTimeline)
            .filter(LifecycleTimeline.farm_id == farm.id)
            .order_by(LifecycleTimeline.created_at.desc())
            .first()
        )
        if not timeline:
            return {"today": None, "message": "No lifecycle timeline generated yet."}

        evidence_rows = (
            self.db.query(TimelineTaskEvidence)
            .filter(TimelineTaskEvidence.timeline_id == timeline.id)
            .order_by(TimelineTaskEvidence.created_at.desc())
            .all()
        )
        evidence_index = {(row.task_date.isoformat(), row.task_title): row for row in evidence_rows}

        today = date.today().isoformat()
        todays_item = next((item for item in timeline.timeline_json if item["date"] == today), None)
        if not todays_item:
            future = next((item for item in timeline.timeline_json if item["date"] > today), None)
            todays_item = future or timeline.timeline_json[-1]

        key = (todays_item["date"], todays_item["title"])
        evidence = evidence_index.get(key)
        todays_item = {
            **todays_item,
            "status": evidence.ai_verdict if evidence else "pending",
            "evidenceId": str(evidence.id) if evidence else None,
            "feedback": evidence.ai_feedback if evidence else "",
        }
        upcoming = []
        for item in timeline.timeline_json:
            item_key = (item["date"], item["title"])
            row = evidence_index.get(item_key)
            upcoming.append(
                {
                    **item,
                    "status": row.ai_verdict if row else "pending",
                    "feedback": row.ai_feedback if row else "",
                }
            )
        return {"today": todays_item, "timelineId": str(timeline.id), "upcoming": upcoming}
