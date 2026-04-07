from __future__ import annotations

from datetime import date

from sqlalchemy.orm import Session

from backend.models import AutomationLog, Crop, DailyTask, FertilizerPlan, Notification, WeatherLog
from backend.services.farm_service import FarmService
from backend.services.lifecycle_service import LifecycleService
from backend.services.weather_service import WeatherService


class AutomationService:
    def __init__(self, db: Session):
        self.db = db
        self.farm_service = FarmService(db)
        self.weather_service = WeatherService()
        self.lifecycle_service = LifecycleService(db)

    @staticmethod
    def _weather_adjustments(weather: dict) -> tuple[list[str], str]:
        summary = weather["weatherSummary"]
        adjustments = []
        if weather["alertLevel"] >= 70:
            adjustments.append("Delay field operations during high rain risk and inspect drainage before irrigation.")
            stage_hint = "wet-risk"
        elif weather["weather"].get("temperatureC", 0) >= 35:
            adjustments.append("Reduce midday water stress with early-morning irrigation and mulch retention.")
            stage_hint = "heat-risk"
        else:
            adjustments.append("Maintain planned irrigation and scouting schedule.")
            stage_hint = "normal"
        return adjustments, stage_hint

    def _upsert_task(self, farm_id, title: str, details: str, priority: str, recommendation_json: dict) -> DailyTask:
        existing = (
            self.db.query(DailyTask)
            .filter(DailyTask.farm_id == farm_id, DailyTask.task_date == date.today(), DailyTask.title == title)
            .first()
        )
        if existing:
            existing.details = details
            existing.priority = priority
            existing.recommendation_json = recommendation_json
            return existing
        task = DailyTask(
            farm_id=farm_id,
            task_date=date.today(),
            title=title,
            details=details,
            priority=priority,
            source="automation",
            recommendation_json=recommendation_json,
        )
        self.db.add(task)
        return task

    def run_daily(self, payload: dict) -> dict:
        farm, crop = self.farm_service.get_or_create_default_farm(
            farm_name=payload["farm_name"],
            location=payload["location"],
            farm_type="field",
            crop_name=payload["crop_name"],
        )
        timeline_record = self.lifecycle_service.ensure_timeline(farm.name, payload["location"], farm.farm_type, payload["crop_name"])
        timeline = self.lifecycle_service.get_today(payload["farm_name"])
        today_item = timeline.get("today") or {
            "title": "Monitoring day",
            "tasks": ["Inspect crop condition", "Review irrigation status"],
            "milestones": [],
        }
        weather = self.weather_service.fetch_live_weather(payload["location"])
        adjustments, stage_hint = self._weather_adjustments(weather)
        stage = payload.get("stage") or (crop.stage if crop else "planning")

        tasks = []
        for index, base_title in enumerate(today_item.get("tasks", []), start=1):
            title = base_title
            if "irrigation" in base_title.lower() and weather["alertLevel"] >= 70:
                title = "Reduce irrigation and inspect drainage"
            elif "fertilizer" in base_title.lower() and weather["alertLevel"] >= 70:
                title = "Delay fertilizer until rain risk drops"

            details = (
                f"{today_item['title']} for {payload['crop_name']} at stage {stage}. "
                f"Weather: {weather['weatherSummary']} "
                f"AI adjustment: {adjustments[0]}"
            )
            task = self._upsert_task(
                farm.id,
                title,
                details,
                "high" if weather["alertLevel"] >= 65 and index == 1 else "normal",
                {"stage": stage, "weather": weather, "timeline": today_item, "adjustments": adjustments},
            )
            tasks.append(task)

        log = WeatherLog(farm_id=farm.id, location=payload["location"], payload_json=weather)
        self.db.add(log)

        reasoning = (
            f"Lifecycle step '{today_item['title']}' was evaluated with weather alert {weather['alertLevel']}. "
            f"Stage hint: {stage_hint}. Primary adjustment: {adjustments[0]}"
        )
        automation_log = AutomationLog(
            farm_id=farm.id,
            crop_id=crop.id if isinstance(crop, Crop) else None,
            log_date=date.today(),
            lifecycle_stage=today_item["title"],
            reasoning=reasoning,
            weather_json=weather,
            decisions_json={"taskTitles": [task.title for task in tasks], "adjustments": adjustments, "timelineId": str(timeline_record.id)},
        )
        self.db.add(automation_log)

        if crop:
            crop.stage = today_item["title"].lower()

        plan = (
            self.db.query(FertilizerPlan)
            .filter(FertilizerPlan.farm_id == farm.id, FertilizerPlan.crop_name == payload["crop_name"])
            .order_by(FertilizerPlan.created_at.desc())
            .first()
        )
        if plan:
            plan.current_stage = today_item["title"].lower()
            updated_plan = []
            for step in plan.plan_json:
                notes = step.get("notes", "")
                if "fertilizer" in step.get("stage", "").lower() or "fertilizer" in today_item["title"].lower():
                    notes = f"{notes} Weather adjustment: {adjustments[0]}".strip()
                updated_plan.append({**step, "notes": notes})
            plan.plan_json = updated_plan

        voice_brief = (
            f"Today's farm task for {payload['crop_name']}: {today_item['title']}. "
            f"Primary action: {tasks[0].title if tasks else today_item['title']}. "
            f"Weather note: {weather['weatherSummary']}"
        )
        notification = Notification(
            farm_id=farm.id,
            kind="daily-automation",
            title=f"Today's AI task for {payload['crop_name']}",
            body=voice_brief,
            voice_text=voice_brief,
        )
        self.db.add(notification)
        self.db.commit()

        return {
            "date": date.today().isoformat(),
            "weather": weather,
            "summary": today_item["title"],
            "riskLevel": weather["alertLevel"],
            "tasks": [{"title": task.title, "details": task.details, "priority": task.priority} for task in tasks],
            "voiceBrief": voice_brief,
            "reasoning": reasoning,
            "notification": {"title": notification.title, "body": notification.body, "voiceText": notification.voice_text},
        }

    def latest_dashboard_snapshot(self, farm_name: str) -> dict:
        farm, crop = self.farm_service.get_or_create_default_farm(farm_name, "Chennai", "field")
        latest_task = (
            self.db.query(DailyTask)
            .filter(DailyTask.farm_id == farm.id)
            .order_by(DailyTask.task_date.desc(), DailyTask.created_at.desc())
            .first()
        )
        notifications = (
            self.db.query(Notification)
            .filter(Notification.farm_id == farm.id)
            .order_by(Notification.created_at.desc())
            .limit(5)
            .all()
        )
        latest_log = (
            self.db.query(AutomationLog)
            .filter(AutomationLog.farm_id == farm.id)
            .order_by(AutomationLog.log_date.desc(), AutomationLog.created_at.desc())
            .first()
        )
        weather = self.weather_service.fetch_live_weather(farm.location or "Chennai")
        return {
            "farm_name": farm.name,
            "weather": weather,
            "today_tasks": [latest_task.title] if latest_task else [],
            "farm": {
                "id": str(farm.id),
                "name": farm.name,
                "location": farm.location,
                "farmType": farm.farm_type,
                "fieldAreaHa": farm.field_area_ha,
                "activeCrop": crop.crop_name if crop else None,
            },
            "todayTask": {
                "title": latest_task.title if latest_task else "No automation run yet",
                "details": latest_task.details if latest_task else "Automation will generate today's tasks.",
                "priority": latest_task.priority if latest_task else "normal",
            },
            "automationStatus": {
                "lastRunDate": latest_log.log_date.isoformat() if latest_log else None,
                "reasoning": latest_log.reasoning if latest_log else "",
            },
            "notifications": [{"title": item.title, "body": item.body} for item in notifications],
        }

    def status(self, farm_name: str) -> dict:
        snapshot = self.latest_dashboard_snapshot(farm_name)
        return {
            "status": "Automation is active" if snapshot["automationStatus"]["lastRunDate"] else "inactive",
            "enabled": True,
            "farm": snapshot["farm"],
            "lastRunDate": snapshot["automationStatus"]["lastRunDate"],
            "reasoning": snapshot["automationStatus"]["reasoning"],
            "todayTask": snapshot["todayTask"],
        }

    def run_for_all_active_farms(self) -> list[dict]:
        active_crops = self.db.query(Crop).filter(Crop.status == "active").all()
        results = []
        seen = set()
        for crop in active_crops:
            farm = crop.farm
            if not farm:
                continue
            key = (farm.id, crop.crop_name)
            if key in seen:
                continue
            seen.add(key)
            results.append(
                self.run_daily(
                    {
                        "farm_name": farm.name,
                        "location": farm.location or "Chennai",
                        "crop_name": crop.crop_name,
                        "stage": crop.stage,
                    }
                )
            )
        return results
