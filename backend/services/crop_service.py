from __future__ import annotations

from statistics import mean

from sqlalchemy.orm import Session

from backend.models import HarvestPrediction
from backend.services.farm_service import FarmService
from backend.services.knowledge import CROP_PROFILES
from backend.services.lifecycle_service import LifecycleService


class CropService:
    def __init__(self, db: Session):
        self.db = db
        self.farm_service = FarmService(db)
        self.lifecycle_service = LifecycleService(db)

    @staticmethod
    def _score_crop(profile: dict, ph: float, rainfall_mm: float, npk: dict) -> tuple[float, str]:
        ph_low, ph_high = profile["ph"]
        rain_low, rain_high = profile["rainfall"]
        ph_mid = mean((ph_low, ph_high))
        rain_mid = mean((rain_low, rain_high))
        ph_score = max(0, 100 - abs(ph - ph_mid) * 20)
        rain_score = max(0, 100 - abs(rainfall_mm - rain_mid) / max(1, (rain_high - rain_low)) * 100)
        nutrient_bonus = 5
        if npk:
            n = npk.get("N", 40)
            p = npk.get("P", 20)
            k = npk.get("K", 20)
            nutrient_bonus = min(15, max(0, (n + p + k) / 10))
        score = round(min(99, (ph_score * 0.4) + (rain_score * 0.45) + nutrient_bonus), 1)
        reason = f"pH fit {ph_score:.0f}/100, rainfall fit {rain_score:.0f}/100, nutrient readiness {nutrient_bonus:.0f}/15."
        return score, reason

    def recommend_crops(self, payload: dict) -> dict:
        farm, crop = self.farm_service.get_or_create_default_farm(
            farm_name=payload["farm_name"],
            location=payload["location"],
            farm_type=payload["farm_type"],
            field_area_ha=payload["field_area_ha"],
            crop_name=payload.get("crop_name"),
        )
        ph = float(payload.get("ph") or 7.0)
        rainfall_mm = float(payload.get("rainfall_mm") or 0.0)
        npk = payload.get("npk") or {}

        ranked = []
        for name, profile in CROP_PROFILES.items():
            score, reason = self._score_crop(profile, ph, rainfall_mm, npk)
            ranked.append(
                {
                    "name": name.title(),
                    "confidence": round(score, 1),
                    "climateCompatibility": round(score, 1),
                    "reason": reason,
                    "estimatedDurationDays": profile["duration_days"],
                }
            )

        ranked.sort(key=lambda item: item["confidence"], reverse=True)
        top_pick = ranked[0]["name"]

        if crop:
            crop.crop_name = payload.get("crop_name") or top_pick
            crop.stage = "planning"
            self.db.commit()

            prediction = HarvestPrediction(
                crop_id=crop.id,
                confidence=ranked[0]["confidence"],
                notes=f"Initial recommendation top pick: {top_pick}",
            )
            self.db.add(prediction)
            self.db.commit()

        self.lifecycle_service.ensure_timeline(
            farm_name=payload["farm_name"],
            location=payload["location"],
            farm_type=payload["farm_type"],
            crop_name=payload.get("crop_name") or top_pick,
        )

        return {
            "farmId": str(farm.id),
            "topPick": top_pick,
            "crops": ranked[:5],
            "notes": f"Recommendations are scored from soil pH, rainfall, and nutrient balance for {farm.location}.",
        }
