"""
AI Crop Lifecycle Timeline Agent - Full Implementation
Implements autonomous agricultural planning with weather adaptation, soil intelligence,
daily AI farm management, photo verification, and dynamic timeline adjustments.
"""

from __future__ import annotations

from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Optional

from sqlalchemy.orm import Session

from backend.config import settings
from backend.models import Crop, LifecycleTimeline, TimelineTaskEvidence
from backend.services.disease_service import DiseaseService
from backend.services.farm_service import FarmService
from backend.services.gemini_service import GeminiService
from backend.services.knowledge import CROP_PROFILES
from backend.services.storage_service import StorageService
from backend.services.weather_service import WeatherService


class LifecycleProgressLog:
    """Memory system for tracking farmer lifecycle history"""

    def __init__(self):
        self.log = []

    def record(
        self,
        log_date: date,
        stage: str,
        task_completed: bool,
        image_uploaded: bool,
        health_score: float,
        adjustment_reason: str = "",
    ):
        """Record daily progress for learning"""
        self.log.append(
            {
                "date": log_date.isoformat(),
                "stage": stage,
                "task_completed": task_completed,
                "image_uploaded": image_uploaded,
                "health_score": health_score,
                "adjustment_reason": adjustment_reason,
            }
        )

    def get_history(self) -> list[dict]:
        """Return full progress log"""
        return self.log

    def average_health_score(self) -> float:
        """Calculate average crop health"""
        if not self.log:
            return 85.0
        scores = [entry["health_score"] for entry in self.log]
        return sum(scores) / len(scores)


class AIFarmManager:
    """Daily intelligence engine that generates task recommendations"""

    def __init__(self, db: Session, location: str):
        self.db = db
        self.location = location
        self.weather_service = WeatherService()
        self.gemini = GeminiService()

    def get_daily_task(
        self,
        current_day: int,
        current_stage: str,
        soil_data: dict,
        weather_forecast: dict,
        health_score: float,
    ) -> dict:
        """Generate intelligent daily task based on multiple factors"""

        # Base task assignment by stage
        stage_tasks = {
            "Germination": ("Plot germination", "Ensure warm, moist soil conditions"),
            "Early Vegetative": ("Monitor emergence", "Check uniform sprouting"),
            "Active Vegetative": ("Weed management", "Remove competing weeds"),
            "Nutrient Development": ("Apply fertilizer", "Split nitrogen application"),
            "Flowering": ("Protect flowers", "Monitor pollinator activity"),
            "Yield Formation": ("Support growth", "Maintain consistent irrigation"),
            "Maturity": ("Pre-harvest check", "Reduce irrigation"),
            "Harvest": ("Begin harvesting", "Monitor moisture before harvest"),
        }

        task_title, default_task = stage_tasks.get(current_stage, ("Routine monitoring", "Daily crop check"))

        # Weather adaptations
        weather_adjustment = ""
        photo_priority = False

        if weather_forecast:
            temp = weather_forecast.get("temperature", 25)
            humidity = weather_forecast.get("humidity", 60)
            rain_mm = weather_forecast.get("rainfall_mm", 0)

            # Temperature checks
            if temp > 35:
                weather_adjustment += "High temperature detected. Increase irrigation frequency to prevent heat stress. "
            elif temp < 10:
                weather_adjustment += "Low temperature. Reduce disease spraying; wait for warmer conditions. "

            # Humidity checks
            if humidity > 85:
                weather_adjustment += "High humidity detected. Increase disease monitoring priority. "
            elif humidity < 40:
                weather_adjustment += "Low humidity. Increase leaf misting to prevent spider mites. "

            # Rain checks
            if rain_mm > 20:
                weather_adjustment += "Heavy rainfall predicted. Skip scheduled irrigation today. "
                
            if rain_mm > 50:
                photo_priority = True
                weather_adjustment += "Risk of waterlogging. Upload field photo after rain. "

        # Soil-based recommendations
        soil_adjustment = ""
        if soil_data:
            n_level = soil_data.get("nitrogen_level", 40)
            p_level = soil_data.get("phosphorus_level", 20)
            k_level = soil_data.get("potassium_level", 20)
            ph = soil_data.get("soil_ph", 6.5)
            moisture = soil_data.get("soil_moisture", 50)

            # Nutrient recommendations
            if n_level < 30:
                soil_adjustment += "Nitrogen low. Apply 50kg urea per hectare. "
            if p_level < 15:
                soil_adjustment += "Phosphorus deficiency. Apply SSP (single superphosphate). "
            if k_level < 15:
                soil_adjustment += "Potassium low. Apply potash fertilizer. "

            # pH adjustments
            if ph < 5.5:
                soil_adjustment += "Soil too acidic. Apply lime to raise pH. "
            elif ph > 8.0:
                soil_adjustment += "Soil too alkaline. Apply sulphur gradually. "

            # Moisture checks
            if moisture < 30 and "Irrigation" not in task_title:
                soil_adjustment += "Soil moisture critically low. Prioritize irrigation. "
            elif moisture > 70:
                soil_adjustment += "Soil saturated. Reduce irrigation. Check drainage. "

        # Health-based task modification
        health_adjustment = ""
        if health_score < 60:
            health_adjustment = "Crop health compromised. Increase monitoring frequency and disease checks. "
            photo_priority = True
        elif health_score < 75:
            health_adjustment = "Crop health below optimal. Consider preventive spray. "

        # Compile full recommendation
        full_task = f"{task_title}. {default_task}"
        if weather_adjustment:
            full_task += f" Weather note: {weather_adjustment}"
        if soil_adjustment:
            full_task += f" Soil adjustment: {soil_adjustment}"
        if health_adjustment:
            full_task += f" Health alert: {health_adjustment}"

        return {
            "task_title": task_title,
            "detailed_instruction": full_task.strip(),
            "photo_required": photo_priority or health_score < 70,
            "urgency": "high" if health_score < 60 else "normal",
            "weather_factors": weather_adjustment if weather_adjustment else None,
            "soil_factors": soil_adjustment if soil_adjustment else None,
        }


class TimelineAdaptationEngine:
    """Handles dynamic timeline adjustments based on crop progress"""

    @staticmethod
    def calculate_growth_offset(
        actual_health_score: float,
        expected_health_score: float = 85.0,
    ) -> int:
        """Calculate days to shift timeline based on growth rate"""
        offset = 0
        health_diff = expected_health_score - actual_health_score

        if health_diff > 15:
            offset = +5  # Growth 5+ days behind
        elif health_diff > 8:
            offset = +3  # Growth 3+ days behind
        elif health_diff < -10:
            offset = -2  # Growth ahead of schedule

        return offset

    @staticmethod
    def shift_future_tasks(
        timeline: list[dict],
        offset_days: int,
    ) -> list[dict]:
        """Shift all future tasks by offset days while maintaining order"""

        if offset_days == 0:
            return timeline

        adjusted = []
        for item in timeline:
            adjusted_item = item.copy()
            if offset_days != 0:
                original_date = datetime.fromisoformat(item["date"]).date()
                adjusted_date = original_date + timedelta(days=offset_days)
                adjusted_item["date"] = adjusted_date.isoformat()
                adjusted_item["dayOffset"] = item.get("dayOffset", 0) + offset_days

            adjusted.append(adjusted_item)

        return adjusted


class AgronomyExplainer:
    """Generates detailed agronomic explanations for farmer actions"""

    def __init__(self):
        self.gemini = GeminiService()

    def explain_task(
        self,
        task_title: str,
        crop_name: str,
        current_stage: str,
        soil_ph: float,
        rainfall_prediction: Optional[str],
        confidence: float = 0.85,
    ) -> dict:
        """Generate detailed explanation for why this task is needed now"""

        prompt = f"""
You are an expert agronomist explaining to a farmer why they must perform a specific farming task.

Task: {task_title}
Crop: {crop_name}
Growth Stage: {current_stage}
Soil pH: {soil_ph}
Weather: {rainfall_prediction or 'Normal conditions'}

Provide a concise explanation covering:
1. WHAT to do (brief action)
2. WHY now (biological reason)
3. CONSEQUENCE if ignored (what happens)
4. CONFIDENCE level

Format:
WHAT: [action]
WHY: [biological reason]
CONSEQUENCE: [if not done]
CONFIDENCE: {confidence * 100:.0f}%

Keep each section to 1-2 sentences. Be specific and farmer-friendly.
"""

        if self.gemini.enabled:
            explanation = self.gemini.chat(prompt)
        else:
            explanation = f"""
WHAT: Perform {task_title} as part of {current_stage} phase.
WHY: Crop biological development requires this intervention at this growth stage.
CONSEQUENCE: Skipping may reduce yield by 10-20% and compromise crop health.
CONFIDENCE: {confidence * 100:.0f}%
"""

        return {
            "explanation": explanation,
            "confidence": confidence,
            "warning": "Failure to act within 48 hours may result in sub-optimal outcomes.",
        }


class LifecyclePlanningService:
    """Main service orchestrating the entire crop lifecycle system"""

    STANDARD_STAGES = [
        "Germination",
        "Early Vegetative",
        "Active Vegetative",
        "Nutrient Development",
        "Flowering",
        "Yield Formation",
        "Maturity",
        "Harvest",
    ]

    def __init__(self, db: Session):
        self.db = db
        self.farm_service = FarmService(db)
        self.storage_service = StorageService()
        self.disease_service = DiseaseService(db)
        self.weather_service = WeatherService()
        self.gemini = GeminiService()
        self.progress_log = LifecycleProgressLog()

    def _assign_stage_by_day(self, day_offset: int, total_duration: int) -> str:
        """Assign crop stage based on day within total duration"""
        stages = self.STANDARD_STAGES
        stage_duration = total_duration / len(stages)

        for i, stage in enumerate(stages):
            stage_start = i * stage_duration
            stage_end = (i + 1) * stage_duration

            if stage_start <= day_offset < stage_end:
                return stage

        return stages[-1]  # Default to final stage

    def build_timeline_with_agriculture_intelligence(
        self,
        start_date: date,
        crop_name: str,
        duration_days: int,
        soil_data: Optional[dict] = None,
        weather_forecast: Optional[dict] = None,
    ) -> list[dict]:
        """Build intelligent timeline considering soil and weather"""

        # Base checkpoints (can be customized per crop)
        checkpoints = [
            (0, "Land preparation", ["Clear field", "Soil moisture check"], ["Field prepared"]),
            (3, "Seed selection", ["Pick certified seed", "Seed treatment"], ["Seed lot approved"]),
            (7, "Sowing", ["Sow field sections", "Record planting density"], ["Sowing completed"]),
            (14, "Irrigation stage 1", ["Inspect moisture", "Calibrate irrigation"], ["Uniform emergence"]),
            (21, "Fertilizer stage 1", ["Apply vegetative feed", "Scout weeds"], ["Canopy development"]),
            (35, "Pest inspection day", ["Scout disease", "Review pest traps"], ["Health checkpoint"]),
            (50, "Growth milestone", ["Shift nutrient ratio", "Maintain irrigation"], ["Flower initiation"]),
            (75, "Irrigation stage 2", ["Support yield stage", "Disease check"], ["Yield building"]),
            (duration_days - 10, "Pre-harvest planning", ["Reduce excess irrigation", "Prepare storage"], ["Harvest window ready"]),
            (duration_days, "Harvest and storage", ["Harvest crop", "Update storage plan"], ["Harvest completed"]),
        ]

        timeline = []
        for offset, title, tasks, milestones in checkpoints:
            day = start_date + timedelta(days=offset)
            stage = self._assign_stage_by_day(offset, duration_days)

            task_item = {
                "date": day.isoformat(),
                "dayOffset": offset,
                "stage": stage,
                "title": title,
                "tasks": tasks,
                "milestones": milestones,
                "crop": crop_name,
                "agronomic_notes": self._get_agronomic_notes(stage, soil_data, weather_forecast),
                "photo_required": self._should_require_photo(stage, offset, duration_days),
            }

            timeline.append(task_item)

        return timeline

    def _get_agronomic_notes(
        self,
        stage: str,
        soil_data: Optional[dict],
        weather_forecast: Optional[dict],
    ) -> str:
        """Get stage-specific agronomic notes"""

        notes = {
            "Germination": "Maintain soil moisture 60-80%. Warm soil accelerates germination.",
            "Early Vegetative": "Light nitrogen feeding. Ensure proper canopy spacing.",
            "Active Vegetative": "Scout for weeds and pests. Monitor for disease symptoms.",
            "Nutrient Development": "Peak nitrogen demand. Stage-optimal balanced nutrition required.",
            "Flowering": "Critical for yield. Prevent flower abortion through adequate moisture.",
            "Yield Formation": "Intensive irrigation management. Pest pressure often high.",
            "Maturity": "Reduce nitrogen to prevent lodging. Monitor moisture for harvest timing.",
            "Harvest": "Harvest at optimal moisture. Prepare for post-harvest handling.",
        }

        base_note = notes.get(stage, "Monitor crop daily.")

        # Adjust based on soil
        if soil_data and soil_data.get("soil_ph", 7) > 7.5:
            base_note += " Soil is alkaline; monitor micronutrient availability."
        if soil_data and soil_data.get("soil_moisture", 50) < 40:
            base_note += " Soil moisture low; prioritize irrigation."

        # Adjust based on weather
        if weather_forecast and weather_forecast.get("rainfall_mm", 0) > 50:
            base_note += " Heavy rain forecast; ensure field drainage."

        return base_note

    def _should_require_photo(self, stage: str, day_offset: int, total_duration: int) -> bool:
        """Determine if photo evidence should be required for this stage"""

        critical_stages = ["Flowering", "Yield Formation", "Maturity"]
        critical_day_offsets = [day_offset for day_offset in [0, 7, 21, 35, 50, 75, total_duration]]

        return stage in critical_stages or day_offset in critical_day_offsets

    def generate_initial_timeline(
        self,
        farm_name: str,
        location: str,
        farm_type: str,
        crop_name: str,
        sowing_date: Optional[date] = None,
        soil_data: Optional[dict] = None,
        weather_forecast: Optional[dict] = None,
    ) -> dict:
        """STEP 1: Generate initial timeline with agricultural intelligence"""

        farm, crop = self.farm_service.get_or_create_default_farm(
            farm_name=farm_name,
            location=location,
            farm_type=farm_type,
            crop_name=crop_name,
        )

        start_date = sowing_date or crop.sowing_date or date.today()
        crop_key = crop_name.strip().lower()
        duration_days = CROP_PROFILES.get(crop_key, {}).get("duration_days", 120)

        # Build intelligent timeline
        timeline = self.build_timeline_with_agriculture_intelligence(
            start_date=start_date,
            crop_name=crop_name,
            duration_days=duration_days,
            soil_data=soil_data,
            weather_forecast=weather_forecast,
        )

        # Persist to database
        if crop:
            crop.sowing_date = start_date
            crop.stage = "scheduled"
            self.db.commit()

        record = LifecycleTimeline(
            farm_id=farm.id,
            crop_id=crop.id if crop else None,
            crop_name=crop_name,
            start_date=start_date,
            end_date=start_date + timedelta(days=duration_days),
            timeline_json=timeline,
        )
        self.db.add(record)
        self.db.commit()
        self.db.refresh(record)

        return {
            "timeline_id": str(record.id),
            "farm_id": str(farm.id),
            "crop": crop_name,
            "duration_days": duration_days,
            "sowing_date": start_date.isoformat(),
            "harvest_date": (start_date + timedelta(days=duration_days)).isoformat(),
            "timeline": timeline,
            "status": "generated",
        }

    def get_daily_instruction(
        self,
        timeline_id: str,
        farm_name: str,
        location: str,
        crop_name: str,
    ) -> dict:
        """STEP 2: Daily AI Farm Manager - Generate today's intelligent task"""

        timeline = self.db.query(LifecycleTimeline).filter(LifecycleTimeline.id == timeline_id).first()

        if not timeline:
            return {"error": "Timeline not found"}

        # Calculate current day
        current_day = (date.today() - timeline.start_date).days
        total_days = (timeline.end_date - timeline.start_date).days

        # Find today's task in timeline
        today_str = date.today().isoformat()
        today_task = next((t for t in timeline.timeline_json if t["date"] == today_str), None)

        if not today_task:
            # Find closest future task
            today_task = next((t for t in timeline.timeline_json if t["date"] > today_str), timeline.timeline_json[-1])

        current_stage = today_task.get("stage", "Active Vegetative")

        # Fetch weather and soil data
        weather_data = self.weather_service.fetch_live_weather(location)
        soil_data = None  # Would be fetched from soil API in production

        # Get recent health score (average from progress log)
        health_score = self.progress_log.average_health_score()

        # Generate intelligent daily task
        farm_manager = AIFarmManager(self.db, location)
        daily_task = farm_manager.get_daily_task(
            current_day=current_day,
            current_stage=current_stage,
            soil_data=soil_data or {},
            weather_forecast=weather_data,
            health_score=health_score,
        )

        # Generate agronomic explanation
        explainer = AgronomyExplainer()
        explanation = explainer.explain_task(
            task_title=daily_task.get("task_title", ""),
            crop_name=crop_name,
            current_stage=current_stage,
            soil_ph=6.5,  # From soil API
            rainfall_prediction=weather_data.get("description") if weather_data else None,
        )

        return {
            "current_day": current_day,
            "total_days": total_days,
            "current_stage": current_stage,
            "today_task": daily_task.get("task_title"),
            "detailed_instruction": daily_task.get("detailed_instruction"),
            "agronomy_explanation": explanation["explanation"],
            "photo_required": daily_task.get("photo_required", False),
            "urgency": daily_task.get("urgency", "normal"),
            "weather_factors": daily_task.get("weather_factors"),
            "soil_factors": daily_task.get("soil_factors"),
            "progress_percentage": round((current_day / total_days) * 100, 1),
            "alerts": self._generate_alerts(timeline, current_day, health_score),
            "next_stage_prediction": self._predict_next_stage(timeline, current_day),
        }

    def _generate_alerts(self, timeline: LifecycleTimeline, current_day: int, health_score: float) -> list[str]:
        """Generate real-time alerts for farmer"""

        alerts = []

        if health_score < 60:
            alerts.append("⚠️ Crop health critically low. Intensive monitoring required.")
        elif health_score < 75:
            alerts.append("⚠️ Crop health below optimal. Consider preventive treatment.")

        # Check for upcoming critical stages
        upcoming_critical = False
        for task in timeline.timeline_json:
            offset = task.get("dayOffset", 0)
            if current_day < offset < current_day + 7:
                if task.get("stage") in ["Flowering", "Yield Formation"]:
                    alerts.append(f"🌾 Critical stage '{task['stage']}' begins in {offset - current_day} days.")
                    upcoming_critical = True

        return alerts

    def _predict_next_stage(self, timeline: LifecycleTimeline, current_day: int) -> dict:
        """Predict next growth stage"""

        current_task = next(
            (t for t in timeline.timeline_json if t.get("dayOffset", 0) <= current_day),
            timeline.timeline_json[0],
        )
        next_task = next(
            (t for t in timeline.timeline_json if t.get("dayOffset", 0) > current_day),
            None,
        )

        if next_task:
            days_until = next_task.get("dayOffset", 0) - current_day
            return {
                "stage": next_task.get("stage", "Unknown"),
                "days_until": days_until,
                "estimated_date": next_task.get("date"),
            }

        return {"stage": "Harvest Complete", "days_until": 0, "estimated_date": timeline.end_date.isoformat()}

    def adapt_timeline_on_photo_verification(
        self,
        timeline_id: str,
        growth_stage_actual: str,
        health_score: float,
        disease_detected: bool,
        farmer_note: str = "",
    ) -> dict:
        """STEP 4 & 5: Adapt timeline based on photo verification feedback"""

        timeline = self.db.query(LifecycleTimeline).filter(LifecycleTimeline.id == timeline_id).first()

        if not timeline:
            return {"error": "Timeline not found"}

        current_day = (date.today() - timeline.start_date).days
        adjustment_reason = ""

        # Calculate growth offset
        adaptation_engine = TimelineAdaptationEngine()
        offset_days = adaptation_engine.calculate_growth_offset(health_score, expected_health_score=85.0)

        # If disease detected, insert treatment task
        if disease_detected:
            # Recommend immediate pest/disease management
            treatment_task = {
                "date": date.today().isoformat(),
                "dayOffset": current_day,
                "stage": "Disease Management",
                "title": "URGENT: Disease Treatment Required",
                "tasks": ["Apply recommended fungicide", "Isolate affected area", "Monitor spread"],
                "milestones": ["Treatment applied", "Disease contained"],
                "photo_required": True,
            }
            timeline.timeline_json.insert(current_day, treatment_task)
            adjustment_reason = "Disease detected; treatment task inserted."

        # If growth is delayed, shift future tasks
        if offset_days != 0:
            adjusted_timeline = adaptation_engine.shift_future_tasks(timeline.timeline_json, offset_days)
            timeline.timeline_json = adjusted_timeline
            adjustment_reason += f" Timeline shifted by {offset_days} days due to growth rate adjustment."

        timeline.updated_at = datetime.utcnow()
        self.db.commit()
        self.db.refresh(timeline)

        # Record in progress log
        self.progress_log.record(
            log_date=date.today(),
            stage=growth_stage_actual,
            task_completed=health_score > 70,
            image_uploaded=True,
            health_score=health_score,
            adjustment_reason=adjustment_reason,
        )

        return {
            "timeline_adjusted": True,
            "adjustment_reason": adjustment_reason,
            "offset_days": offset_days,
            "new_harvest_date": (timeline.end_date + timedelta(days=offset_days)).isoformat(),
            "progress_log": self.progress_log.get_history(),
        }


# Backward compatibility wrapper
class LifecycleService(LifecyclePlanningService):
    """Extended service maintaining backward compatibility with existing code"""

    def ensure_timeline(
        self,
        farm_name: str,
        location: str,
        farm_type: str,
        crop_name: str,
        sowing_date: Optional[date] = None,
    ) -> LifecycleTimeline:
        """Backward compatible method"""
        existing = (
            self.db.query(LifecycleTimeline)
            .filter(
                LifecycleTimeline.farm_id == self.farm_service.get_or_create_default_farm(farm_name, location, farm_type)[0].id,
                LifecycleTimeline.crop_name == crop_name,
            )
            .order_by(LifecycleTimeline.created_at.desc())
            .first()
        )
        if existing:
            return existing

        result = self.generate_initial_timeline(
            farm_name=farm_name,
            location=location,
            farm_type=farm_type,
            crop_name=crop_name,
            sowing_date=sowing_date,
        )

        return self.db.query(LifecycleTimeline).filter(LifecycleTimeline.id == result["timeline_id"]).first()

    def generate(self, payload: dict) -> dict:
        """Backward compatible method"""
        sowing_date = (
            datetime.fromisoformat(payload["sowing_date"]).date() if payload.get("sowing_date") else date.today()
        )

        result = self.generate_initial_timeline(
            farm_name=payload.get("farm_name", "Demo Farm"),
            location=payload.get("location", "Chennai"),
            farm_type=payload.get("farm_type", "field"),
            crop_name=payload.get("crop_name", "Paddy"),
            sowing_date=sowing_date,
        )

        return result

    def generate_from_current_state(self, payload: dict) -> dict:
        """Backward compatible method"""
        return self.generate_initial_timeline(
            farm_name=payload.get("farm_name", "Demo Farm"),
            location=payload.get("location", "Chennai"),
            farm_type=payload.get("farm_type", "field"),
            crop_name=payload.get("crop_name", "Paddy"),
        )

    def get_today(self, farm_name: str) -> dict:
        """Backward compatible method"""
        farm, _ = self.farm_service.get_or_create_default_farm(farm_name, "Chennai", "field")
        timeline = (
            self.db.query(LifecycleTimeline)
            .filter(LifecycleTimeline.farm_id == farm.id)
            .order_by(LifecycleTimeline.created_at.desc())
            .first()
        )

        if not timeline:
            return {"today": None, "message": "No lifecycle timeline generated yet."}

        if timeline.id:
            daily_task = self.get_daily_instruction(
                timeline_id=str(timeline.id),
                farm_name=farm_name,
                location="Chennai",
                crop_name=timeline.crop_name,
            )
            daily_task["timeline_id"] = str(timeline.id)
            return daily_task

        return {"error": "Could not retrieve daily task"}
