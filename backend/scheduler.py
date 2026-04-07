from __future__ import annotations

from apscheduler.schedulers.background import BackgroundScheduler

from backend.config import settings
from backend.database import SessionLocal
from backend.services.automation_service import AutomationService


scheduler = BackgroundScheduler(timezone="Asia/Kolkata")


def run_scheduled_automation() -> None:
    db = SessionLocal()
    try:
        results = AutomationService(db).run_for_all_active_farms()
        if not results:
            AutomationService(db).run_daily(
                {
                    "farm_name": "Demo Farm",
                    "location": "Chennai",
                    "crop_name": "Paddy",
                    "stage": "vegetative",
                }
            )
    finally:
        db.close()


def start_scheduler() -> None:
    if scheduler.running:
        return
    scheduler.add_job(run_scheduled_automation, "interval", hours=settings.scheduler_hours, id="farm-brain-daily", replace_existing=True)
    scheduler.start()


def stop_scheduler() -> None:
    if scheduler.running:
        scheduler.shutdown(wait=False)
