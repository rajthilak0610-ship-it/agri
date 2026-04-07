"""
Agricultural Lifecycle Planning AI
Generates crop-specific daily timelines with farming tasks, irrigation, fertilizer, and risk management.
"""

from datetime import datetime, timedelta
from typing import Optional
from enum import Enum


class SoilType(str, Enum):
    SANDY = "sandy"
    LOAMY = "loamy"
    CLAY = "clay"
    CLAYEY_LOAM = "clayey_loam"


class Season(str, Enum):
    KHARIF = "kharif"  # Monsoon (Jun-Oct)
    RABI = "rabi"  # Winter (Oct-Feb)
    SUMMER = "summer"  # (Feb-May)


# Crop-specific lifecycle configurations
CROP_LIFECYCLES = {
    "Paddy": {
        "duration_days": 135,
        "stages": {
            "Nursery": {"days": (0, 20), "description": "Seed preparation and seedling growth"},
            "Land Preparation": {"days": (15, 25), "description": "Field puddling and leveling"},
            "Transplanting": {"days": (20, 35), "description": "Seedlings transferred to main field"},
            "Vegetative": {"days": (35, 75), "description": "Tiller formation and leaf development"},
            "Reproductive": {"days": (75, 105), "description": "Panicle emergence and flowering"},
            "Grain Filling": {"days": (105, 130), "description": "Grain development and ripening"},
            "Maturity": {"days": (130, 135), "description": "Ready for harvest"},
        },
        "water_needs": "5000-7500 mm",
        "ph_range": (6.0, 7.5),
        "npk_requirement": {"N": 60, "P": 30, "K": 40},
    },
    "Wheat": {
        "duration_days": 120,
        "stages": {
            "Germination": {"days": (0, 10), "description": "Seed imbibition and radicle emergence"},
            "Seedling": {"days": (10, 25), "description": "Leaf emergence and root development"},
            "Tillering": {"days": (25, 55), "description": "Side shoot formation"},
            "Stem Elongation": {"days": (55, 75), "description": "Internodal elongation"},
            "Heading": {"days": (75, 90), "description": "Spike emergence and flowering"},
            "Grain Filling": {"days": (90, 115), "description": "Grain development"},
            "Maturity": {"days": (115, 120), "description": "Ready for harvest"},
        },
        "water_needs": "450-650 mm",
        "ph_range": (6.5, 7.5),
        "npk_requirement": {"N": 120, "P": 60, "K": 40},
    },
    "Maize": {
        "duration_days": 110,
        "stages": {
            "Germination": {"days": (0, 7), "description": "Seed imbibition and emergence"},
            "Seedling": {"days": (7, 20), "description": "V2-V4 (2-4 leaves)"},
            "Vegetative": {"days": (20, 60), "description": "Rapid leaf and root development"},
            "Reproductive": {"days": (60, 85), "description": "Flowering and silking"},
            "Grain Filling": {"days": (85, 105), "description": "Grain development"},
            "Maturity": {"days": (105, 110), "description": "Ready for harvest"},
        },
        "water_needs": "400-600 mm",
        "ph_range": (6.0, 7.5),
        "npk_requirement": {"N": 150, "P": 60, "K": 40},
    },
    "Sugarcane": {
        "duration_days": 360,
        "stages": {
            "Germination": {"days": (0, 20), "description": "Seed piece sprouting"},
            "Early Growth": {"days": (20, 90), "description": "Shoot emergence and tillering"},
            "Mid Growth": {"days": (90, 180), "description": "Rapid shoot elongation"},
            "Late Growth": {"days": (180, 300), "description": "Moisture accumulation in stalks"},
            "Maturity": {"days": (300, 360), "description": "Sugar accumulation complete"},
        },
        "water_needs": "1500-2250 mm",
        "ph_range": (6.0, 7.5),
        "npk_requirement": {"N": 150, "P": 60, "K": 80},
    },
    "Cotton": {
        "duration_days": 180,
        "stages": {
            "Germination": {"days": (0, 10), "description": "Seed imbibition and emergence"},
            "Seedling": {"days": (10, 30), "description": "Cotyledon and early leaf emergence"},
            "Pre-flowering": {"days": (30, 60), "description": "Vegetative growth"},
            "Flowering": {"days": (60, 120), "description": "Square formation to anthesis"},
            "Boll Development": {"days": (120, 160), "description": "Boll enlargement and filling"},
            "Maturity": {"days": (160, 180), "description": "Fiber development and opening"},
        },
        "water_needs": "700-1050 mm",
        "ph_range": (6.0, 8.0),
        "npk_requirement": {"N": 120, "P": 60, "K": 60},
    },
}

# Soil-specific adjustments
SOIL_ADJUSTMENTS = {
    SoilType.SANDY: {
        "water_multiplier": 1.2,  # More frequent irrigation
        "npk_multiplier": 1.1,  # Slightly more fertilizer due to leaching
        "retention": 0.3,
    },
    SoilType.LOAMY: {
        "water_multiplier": 1.0,
        "npk_multiplier": 1.0,
        "retention": 0.6,
    },
    SoilType.CLAY: {
        "water_multiplier": 0.8,
        "npk_multiplier": 0.95,
        "retention": 0.9,
    },
    SoilType.CLAYEY_LOAM: {
        "water_multiplier": 0.9,
        "npk_multiplier": 1.0,
        "retention": 0.8,
    },
}

# Season-specific adjustments
SEASON_ADJUSTMENTS = {
    Season.KHARIF: {
        "rainfall_factor": 0.7,  # Monsoon provides water
        "temperature_factor": 1.0,
        "duration_adjustment": 0,
    },
    Season.RABI: {
        "rainfall_factor": 1.3,  # Manual irrigation needed
        "temperature_factor": 0.8,
        "duration_adjustment": -5,  # Slightly shorter growth period
    },
    Season.SUMMER: {
        "rainfall_factor": 1.4,  # High irrigation need
        "temperature_factor": 1.2,
        "duration_adjustment": -10,
    },
}

# Region-specific rainfall data
REGION_RAINFALL = {
    "Chennai": {"annual": 1400, "monsoon": 950},
    "Delhi": {"annual": 714, "monsoon": 648},
    "Mumbai": {"annual": 2340, "monsoon": 2100},
    "Bangalore": {"annual": 860, "monsoon": 650},
    "Kolkata": {"annual": 1600, "monsoon": 1450},
}

# Daily task templates by stage and crop
TASK_TEMPLATES = {
    "Germination": {
        "task": "Monitor soil moisture and seed germination",
        "farmer_action": "Check soil moisture daily. Ensure temperature 25-30°C. Provide light shade if needed.",
        "expected_visual": "Seed swelling, radicle emergence (white root tip visible)",
        "irrigation": "Keep soil moist but not waterlogged. Daily light watering.",
        "fertilizer": "None - use stored seed nutrients",
        "risks": ["Seed rot from over-watering", "Poor germination from low temperature", "Bird damage"],
    },
    "Seedling": {
        "task": "Manage seedling health and development",
        "farmer_action": "Thin overcrowded seedlings. Remove diseased plants. Maintain 25-28°C temperature.",
        "expected_visual": "2-4 true leaves emerging. Strong green color.",
        "irrigation": "Daily watering in morning. Reduce frequency if rain occurs.",
        "fertilizer": "Apply dilute liquid fertilizer (5g/liter) every 5 days",
        "risks": ["Damping off disease", "Nutrient deficiency (yellowing)", "Excessive shade"],
    },
    "Vegetative": {
        "task": "Promote vigorous growth and tiller formation",
        "farmer_action": "Apply NPK fertilizer. Monitor pest/disease. Ensure adequate spacing.",
        "expected_visual": "Rapid leaf expansion. Tiller emergence at base.",
        "irrigation": "Maintain soil moisture at 70-80% capacity. 2-3 irrigations per week.",
        "fertilizer": "Apply 50% of total nitrogen. Full phosphorus and potassium.",
        "risks": ["Nutrient deficiency", "Pest attack (stem borer, leaf roller)", "Water stress"],
    },
    "Reproductive": {
        "task": "Support flowering and pollen development",
        "farmer_action": "Maintain consistent moisture. Apply remaining nitrogen. Scout for pests.",
        "expected_visual": "Panicle/grain emergence. Flower buds visible.",
        "irrigation": "Critical stage - maintain consistent soil moisture. 3-4 irrigations per week.",
        "fertilizer": "Apply remaining 50% nitrogen. Support with K if available.",
        "risks": ["Water stress affects grain set", "Pest pressure (shoot fly, stem borer)", "Disease (blast, leaf spot)"],
    },
    "Grain Filling": {
        "task": "Maximize grain development and minimize losses",
        "farmer_action": "Reduce nitrogen application. Maintain moisture. Manage pests carefully.",
        "expected_visual": "Grains enlarging. Green to golden color transition.",
        "irrigation": "Reduce frequency but maintain moisture. 2 irrigations per week.",
        "fertilizer": "Minimal nitrogen. Avoid excess as it delays maturity.",
        "risks": ["Bird/rodent damage", "Grain disease (fungal)", "Premature grain fall"],
    },
    "Maturity": {
        "task": "Prepare for harvest",
        "farmer_action": "Stop irrigation 7-10 days before harvest. Check soil moisture.",
        "expected_visual": "Golden-brown color. Grains hard and difficult to break by nail.",
        "irrigation": "Stop irrigation. Allow soil to dry.",
        "fertilizer": "None - harvest when ready",
        "risks": ["Shattering (grain fall)", "Mold in humid conditions", "Unexpected rain"],
    },
}


class CropLifecyclePlanner:
    """Plans crop lifecycle with daily tasks, irrigation, and fertilizer management."""

    def __init__(
        self,
        crop_name: str,
        soil_type: str,
        location: str,
        field_size_ha: float,
        season: str,
        planting_date: str,
    ):
        self.crop_name = crop_name
        self.soil_type = SoilType(soil_type.lower())
        self.location = location
        self.field_size_ha = field_size_ha
        self.season = Season(season.lower())
        self.planting_date = datetime.strptime(planting_date, "%Y-%m-%d")

        if crop_name not in CROP_LIFECYCLES:
            raise ValueError(f"Crop '{crop_name}' not supported. Available: {list(CROP_LIFECYCLES.keys())}")

    def _get_daily_task(self, day: int, stage_name: str) -> dict:
        """Generate task for specific day in stage."""
        template = TASK_TEMPLATES.get(stage_name, TASK_TEMPLATES["Vegetative"])
        
        # Vary task slightly based on day progression in stage
        base_task = template["task"]
        if day % 5 == 0:
            base_task = f"{base_task} (Mid-stage review)"
        elif day % 10 == 0:
            base_task = f"{base_task} (Weekly assessment)"

        return {
            "day": day,
            "task_name": base_task,
            "farmer_action": template["farmer_action"],
            "expected_crop_condition": template["expected_visual"],
            "irrigation_advice": template["irrigation"],
            "fertilizer_advice": template["fertilizer"],
            "risk_warnings": template["risks"],
            "date": (self.planting_date + timedelta(days=day)).strftime("%Y-%m-%d"),
        }

    def generate_timeline(self) -> dict:
        """Generate complete crop lifecycle timeline."""
        crop_config = CROP_LIFECYCLES[self.crop_name]
        soil_adj = SOIL_ADJUSTMENTS[self.soil_type]
        season_adj = SEASON_ADJUSTMENTS[self.season]

        # Adjust total duration based on season
        total_days = int(crop_config["duration_days"] + season_adj["duration_adjustment"])

        # Get rainfall data
        rainfall = REGION_RAINFALL.get(self.location, {}).get("annual", 800)
        monsoon_rainfall = REGION_RAINFALL.get(self.location, {}).get("monsoon", 500)

        stages = []
        for stage_name, stage_config in crop_config["stages"].items():
            start_day, end_day = stage_config["days"]
            
            # Adjust stage duration based on season
            adjusted_start = int(start_day * (1 + season_adj["duration_adjustment"] / total_days))
            adjusted_end = int(end_day * (1 + season_adj["duration_adjustment"] / total_days))
            
            # Cap to total days
            adjusted_end = min(adjusted_end, total_days)

            daily_tasks = []
            for day in range(adjusted_start, min(adjusted_end + 1, total_days + 1)):
                task = self._get_daily_task(day, stage_name)
                daily_tasks.append(task)

            stages.append({
                "stage": stage_name,
                "stage_number": len(stages) + 1,
                "start_day": adjusted_start,
                "end_day": adjusted_end,
                "duration_days": adjusted_end - adjusted_start + 1,
                "description": stage_config["description"],
                "daily_tasks": daily_tasks,
                "total_tasks_in_stage": len(daily_tasks),
            })

        # Calculate fertilizer recommendations
        npk_base = crop_config["npk_requirement"]
        npk_adjusted = {
            "N": int(npk_base["N"] * soil_adj["npk_multiplier"]),
            "P": int(npk_base["P"] * soil_adj["npk_multiplier"]),
            "K": int(npk_base["K"] * soil_adj["npk_multiplier"]),
        }

        # Calculate water needs (in mm)
        water_base = 5500  # average
        water_adjusted = int(water_base * soil_adj["water_multiplier"] * season_adj["rainfall_factor"])

        # Estimated yield (topic)
        estimated_yield = self._estimate_yield(rainfall, self.soil_type, total_days)

        return {
            "crop": self.crop_name,
            "location": self.location,
            "soil_type": self.soil_type.value,
            "season": self.season.value,
            "planting_date": self.planting_date.strftime("%Y-%m-%d"),
            "total_days": total_days,
            "expected_harvest_date": (self.planting_date + timedelta(days=total_days)).strftime("%Y-%m-%d"),
            "field_size_ha": self.field_size_ha,
            "soil_ph_range": crop_config["ph_range"],
            "water_requirement_mm": water_adjusted,
            "regional_rainfall_mm": rainfall,
            "npk_requirement_kg_per_ha": npk_adjusted,
            "estimated_yield_tons_per_ha": estimated_yield,
            "stages": stages,
            "total_stages": len(stages),
            "total_daily_tasks": sum(s["total_tasks_in_stage"] for s in stages),
            "management_notes": self._generate_management_notes(),
        }

    def _estimate_yield(self, rainfall: float, soil: SoilType, duration: int) -> float:
        """Estimate potential yield based on conditions."""
        base_yield = {
            "Paddy": 5.0,
            "Wheat": 4.5,
            "Maize": 6.0,
            "Sugarcane": 60.0,
            "Cotton": 1.5,
        }.get(self.crop_name, 3.0)

        rainfall_factor = (rainfall / 1000) * 0.3 if rainfall > 0 else 0.5
        soil_factor = {
            SoilType.SANDY: 0.8,
            SoilType.LOAMY: 1.0,
            SoilType.CLAY: 0.95,
            SoilType.CLAYEY_LOAM: 1.0,
        }[soil]

        duration_factor = 1.0 if duration >= CROP_LIFECYCLES[self.crop_name]["duration_days"] else 0.9

        estimated = base_yield * (0.7 + rainfall_factor) * soil_factor * duration_factor
        return round(estimated, 2)

    def _generate_management_notes(self) -> list:
        """Generate crop-specific management recommendations."""
        notes = []

        if self.soil_type == SoilType.SANDY:
            notes.append("Sandy soil: Increase irrigation frequency to prevent water stress. Add organic matter.")
        elif self.soil_type == SoilType.CLAY:
            notes.append("Clay soil: Ensure good drainage. Avoid waterlogging during monsoon.")

        if self.season == Season.SUMMER:
            notes.append("Summer season: Use mulching to conserve soil moisture. Irrigate early morning.")
        elif self.season == Season.KHARIF:
            notes.append("Monsoon season: Monitor for fungal diseases due to high humidity.")

        if self.crop_name == "Paddy":
            notes.append("Paddy-specific: Maintain 5cm water layer during vegetative stage. Use alternate wetting/drying.")
        elif self.crop_name == "Wheat":
            notes.append("Wheat-specific: Apply 3-4 irrigations for good yield. Avoid excess nitrogen application.")
        elif self.crop_name == "Cotton":
            notes.append("Cotton-specific: Monitor for pest pressure (help moth). Use pheromone traps.")

        return notes


def generate_crop_lifecycle(
    crop_name: str,
    soil_type: str,
    location: str,
    field_size_ha: float,
    season: str,
    planting_date: str,
) -> dict:
    """
    Main entry point for lifecycle generation.
    
    Args:
        crop_name: Crop to plan (Paddy, Wheat, Maize, Sugarcane, Cotton)
        soil_type: sandy, loamy, clay, clayey_loam
        location: City/region name
        field_size_ha: Field size in hectares
        season: kharif, rabi, summer
        planting_date: YYYY-MM-DD format
    
    Returns:
        Complete lifecycle timeline with daily tasks
    """
    planner = CropLifecyclePlanner(
        crop_name=crop_name,
        soil_type=soil_type,
        location=location,
        field_size_ha=field_size_ha,
        season=season,
        planting_date=planting_date,
    )
    return planner.generate_timeline()


# Example usage
if __name__ == "__main__":
    import json

    lifecycle = generate_crop_lifecycle(
        crop_name="Paddy",
        soil_type="loamy",
        location="Chennai",
        field_size_ha=2.5,
        season="kharif",
        planting_date="2026-06-15",
    )

    print(json.dumps(lifecycle, indent=2))
