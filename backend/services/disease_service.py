from __future__ import annotations

import shutil
from pathlib import Path

from sqlalchemy.orm import Session
from ultralytics import YOLO

from backend.config import settings
from backend.models import DiseaseReport
from backend.services.farm_service import FarmService
from backend.services.knowledge import DISEASE_LIBRARY


class DiseaseService:
    _model = None

    def __init__(self, db: Session):
        self.db = db
        self.farm_service = FarmService(db)

    @classmethod
    def get_model(cls):
        if cls._model is None:
            model_path = settings.yolo_model_path if settings.yolo_model_path.exists() else settings.fallback_yolo_model_path
            cls._model = YOLO(str(model_path))
        return cls._model

    @staticmethod
    def _normalize_label(label: str) -> str:
        normalized = label.lower().replace(" ", "_")
        for key in DISEASE_LIBRARY:
            if key in normalized:
                return key
        return "healthy" if "healthy" in normalized else "bacterial_spot"

    def scan(self, farm_name: str, location: str, crop_name: str, image_path: Path) -> dict:
        farm, crop = self.farm_service.get_or_create_default_farm(farm_name, location, "field", crop_name=crop_name)
        persisted_path = settings.uploads_dir / image_path.name
        if image_path.resolve() != persisted_path.resolve():
            shutil.copy2(image_path, persisted_path)

        results = self.get_model()(str(persisted_path))
        predictions = []
        highest_conf = 0.0
        best_label = "healthy"
        for result in results:
            for box in result.boxes:
                label = result.names[int(box.cls)]
                confidence = float(box.conf)
                bbox = box.xyxy.tolist()[0]
                predictions.append({"class": label, "confidence": confidence, "bbox": bbox})
                if confidence > highest_conf:
                    highest_conf = confidence
                    best_label = label

        disease_key = self._normalize_label(best_label)
        knowledge = DISEASE_LIBRARY[disease_key]
        severity = min(95, max(5, int(highest_conf * 100) if predictions else 8))
        health = max(5, 100 - severity)

        report = DiseaseReport(
            farm_id=farm.id,
            crop_id=crop.id if crop else None,
            image_path=str(persisted_path),
            yolo_predictions=predictions,
            severity_score=severity,
            disease_label=best_label.replace("_", " ").title(),
            treatment_advice=knowledge["treatment"],
            explanation=knowledge["explanation"],
        )
        self.db.add(report)
        self.db.commit()

        return {
            "reportId": str(report.id),
            "plantName": knowledge["plant_name"] if disease_key != "healthy" else crop_name or knowledge["plant_name"],
            "diseaseDetection": report.disease_label,
            "severityScore": severity,
            "cropHealthScore": health,
            "affectedAreaExplanation": knowledge["explanation"],
            "treatment": knowledge["treatment"],
            "prevention": knowledge["prevention"],
            "highlights": predictions,
            "yolo": {"predictions": predictions, "error": None},
            "count": len(predictions),
            "predictions": predictions,
        }
