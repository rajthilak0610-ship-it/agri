from __future__ import annotations

from backend.services.crop_service import CropService


class CropIntelligenceAgent:
    def __init__(self, crop_service: CropService):
        self.crop_service = crop_service

    def run(self, payload: dict) -> dict:
        return self.crop_service.recommend_crops(payload)
