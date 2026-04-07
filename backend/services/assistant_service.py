from __future__ import annotations

from sqlalchemy.orm import Session

from backend.services.automation_service import AutomationService
from backend.services.gemini_service import GeminiService
from backend.services.lifecycle_service import LifecycleService


class AssistantService:
    def __init__(self, db: Session):
        self.db = db
        self.gemini = GeminiService()
        self.automation_service = AutomationService(db)
        self.lifecycle_service = LifecycleService(db)

    def chat(self, payload: dict) -> dict:
        snapshot = self.automation_service.latest_dashboard_snapshot(payload["farm_name"])
        today = self.lifecycle_service.get_today(payload["farm_name"])
        fallback = (
            f"For {payload['crop_name']} in {payload['location']}, today's focus is "
            f"{snapshot['todayTask']['title']}. Next lifecycle step: "
            f"{(today.get('today') or {}).get('title', 'Generate a lifecycle first')}."
        )
        answer = self.gemini.chat(
            prompt=(
                "You are an agriculture assistant helping a farmer.\n"
                f"Farm snapshot: {snapshot}\n"
                f"Lifecycle today: {today}\n"
                f"Farmer question: {payload['message']}\n"
                "Explain decisions simply and suggest next actions."
            ),
            fallback=fallback,
        )
        return {
            "reply": answer,
            "context": snapshot,
            "detectedLanguage": "Unknown",
        }
