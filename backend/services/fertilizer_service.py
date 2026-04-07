from __future__ import annotations

from sqlalchemy.orm import Session

from backend.models import FertilizerPlan
from backend.services.farm_service import FarmService
from backend.services.knowledge import FERTILIZER_ADVICE


class FertilizerService:
    STAGE_TEMPLATES = [
        ("land prep", "Day -7 to 0", ["Farmyard manure", "Basal NPK mix"]),
        ("vegetative", "Day 15 to 30", ["Urea split dose", "Micronutrient foliar spray"]),
        ("flowering", "Day 35 to 55", ["DAP or balanced NPK", "Calcium / boron support"]),
        ("fruiting", "Day 55 to 85", ["Potash support", "Water-soluble NPK"]),
        ("pre-harvest", "Day 7 before harvest", ["Light potash support", "Residue-safe foliar nutrition"]),
    ]

    def __init__(self, db: Session):
        self.db = db
        self.farm_service = FarmService(db)

    @staticmethod
    def _band(value: float, low: float, high: float, prefix: str) -> str:
        if value < low:
            return f"{prefix}Low"
        if value > high:
            return f"{prefix}High"
        return f"{prefix}Balanced"

    def plan(self, payload: dict) -> dict:
        farm, crop = self.farm_service.get_or_create_default_farm(
            farm_name=payload["farm_name"],
            location=payload["location"],
            farm_type="field",
            field_area_ha=payload["area_ha"],
            crop_name=payload["crop_name"],
        )

        soil_npk = payload.get("soil_npk") or {}
        bands = [
            self._band(float(soil_npk.get("N", 40)), 30, 70, "N"),
            self._band(float(soil_npk.get("P", 20)), 15, 40, "P"),
            self._band(float(soil_npk.get("K", 20)), 15, 45, "K"),
        ]

        adjustments = []
        for band in bands:
            if band in FERTILIZER_ADVICE:
                adjustments.extend(FERTILIZER_ADVICE[band])

        schedule = []
        for stage, window, products in self.STAGE_TEMPLATES:
            schedule.append(
                {
                    "stage": stage,
                    "window": window,
                    "products": products,
                    "fertilizer_type": products[0] if products else "Generic",
                    "quantity_kg_per_acre": 25,
                    "notes": f"Current stage focus: {payload['current_stage']}. Weather note: {payload.get('weather_summary') or 'normal conditions'}",
                }
            )

        plan = FertilizerPlan(
            farm_id=farm.id,
            crop_id=crop.id if crop else None,
            crop_name=payload["crop_name"],
            plan_json=schedule,
            current_stage=payload["current_stage"],
        )
        self.db.add(plan)
        self.db.commit()

        return {
            "farmId": str(farm.id),
            "recommendations": schedule,
            "schedule": schedule,
            "weatherAdjustments": adjustments[:6],
            "currentStage": payload["current_stage"],
        }
