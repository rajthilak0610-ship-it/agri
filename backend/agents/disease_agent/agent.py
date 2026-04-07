from __future__ import annotations

from pathlib import Path

from backend.services.disease_service import DiseaseService


class DiseaseDetectionAgent:
    def __init__(self, disease_service: DiseaseService):
        self.disease_service = disease_service

    def run(self, farm_name: str, location: str, crop_name: str, image_path: Path) -> dict:
        return self.disease_service.scan(farm_name, location, crop_name, image_path)
