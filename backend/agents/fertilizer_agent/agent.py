from __future__ import annotations

from backend.services.fertilizer_service import FertilizerService


class FertilizerPlanningAgent:
    def __init__(self, fertilizer_service: FertilizerService):
        self.fertilizer_service = fertilizer_service

    def run(self, payload: dict) -> dict:
        return self.fertilizer_service.plan(payload)
