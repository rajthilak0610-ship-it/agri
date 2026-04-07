from __future__ import annotations

from backend.services.lifecycle_service import LifecycleService


class LifecyclePlanningAgent:
    def __init__(self, lifecycle_service: LifecycleService):
        self.lifecycle_service = lifecycle_service

    def run(self, payload: dict) -> dict:
        return self.lifecycle_service.generate(payload)
