from __future__ import annotations

from backend.services.automation_service import AutomationService


class AutomationAgent:
    def __init__(self, automation_service: AutomationService):
        self.automation_service = automation_service

    def run(self, payload: dict) -> dict:
        return self.automation_service.run_daily(payload)
