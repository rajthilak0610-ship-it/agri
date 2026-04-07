"""
AI Crop Lifecycle Agent - Orchestrator
Routes lifecycle planning requests to the enhanced lifecycle service.
"""

from __future__ import annotations

from backend.services.lifecycle_service_enhanced import LifecyclePlanningService


class LifecyclePlanningAgent:
    """Agent coordinating crop lifecycle planning and management"""

    def __init__(self, lifecycle_service: LifecyclePlanningService):
        self.service = lifecycle_service

    def run(self, payload: dict) -> dict:
        """Execute lifecycle planning"""
        return self.service.generate(payload)

    def get_daily_task(self, timeline_id: str, farm_name: str, location: str, crop_name: str) -> dict:
        """Get today's intelligent farming task"""
        return self.service.get_daily_instruction(timeline_id, farm_name, location, crop_name)

    def adapt_on_verification(
        self,
        timeline_id: str,
        growth_stage: str,
        health_score: float,
        disease_detected: bool,
    ) -> dict:
        """Adapt timeline after photo verification"""
        return self.service.adapt_timeline_on_photo_verification(
            timeline_id, growth_stage, health_score, disease_detected
        )
