from __future__ import annotations

from datetime import date, datetime
from pathlib import Path

from sqlalchemy.orm import Session

from backend.models import Crop, LifecycleTimeline, TimelineTaskEvidence
from backend.services.disease_service import DiseaseService
from backend.services.farm_service import FarmService
from backend.services.gemini_service import GeminiService


class TimelineTaskService:
    def __init__(self, db: Session):
        self.db = db
        self.farm_service = FarmService(db)
        self.gemini = GeminiService()

    @staticmethod
    def _normalize_task_date(task_date: str | None) -> date:
        if task_date:
            return datetime.fromisoformat(task_date).date()
        return date.today()

    def submit_evidence(
        self,
        farm_name: str,
        location: str,
        crop_name: str,
        task_title: str,
        farmer_note: str,
        task_date: str | None,
        image_path: Path,
    ) -> dict:
        farm, crop = self.farm_service.get_or_create_default_farm(
            farm_name=farm_name,
            location=location,
            farm_type="field",
            crop_name=crop_name,
        )
        timeline = (
            self.db.query(LifecycleTimeline)
            .filter(LifecycleTimeline.farm_id == farm.id)
            .order_by(LifecycleTimeline.created_at.desc())
            .first()
        )

        disease_service = DiseaseService(self.db)
        scan = disease_service.scan(farm_name, location, crop_name, image_path)

        severity = scan["severityScore"]
        if severity <= 25:
            verdict = "proceed"
            confidence = 0.82
            feedback = f"Image looks acceptable for '{task_title}'. Proceed to the next step."
        elif severity <= 55:
            verdict = "correct"
            confidence = 0.68
            feedback = f"Task '{task_title}' is partly acceptable. Correct the visible issues before moving on."
        else:
            verdict = "redo"
            confidence = 0.73
            feedback = f"Visible crop stress is too high for '{task_title}'. Redo the task after treatment or rework."

        if self.gemini.enabled:
            prompt = (
                "You are validating a farmer's proof submission.\n"
                f"Task: {task_title}\n"
                f"Farmer note: {farmer_note}\n"
                f"Detected disease signal: {scan['diseaseDetection']}\n"
                f"Severity: {severity}\n"
                "Return a single short verdict-focused instruction."
            )
            feedback = self.gemini.chat(prompt, feedback)

        record = TimelineTaskEvidence(
            farm_id=farm.id,
            crop_id=crop.id if isinstance(crop, Crop) else None,
            timeline_id=timeline.id if timeline else None,
            task_date=self._normalize_task_date(task_date),
            task_title=task_title,
            evidence_image_path=str(image_path),
            farmer_note=farmer_note,
            ai_verdict=verdict,
            ai_feedback=feedback,
            confidence=confidence,
            metadata_json={"scan": scan},
        )
        self.db.add(record)

        if crop and verdict == "proceed":
            crop.stage = task_title.lower()

        self.db.commit()
        self.db.refresh(record)
        return {
            "evidenceId": str(record.id),
            "verdict": verdict,
            "feedback": feedback,
            "confidence": confidence,
            "scan": scan,
        }
