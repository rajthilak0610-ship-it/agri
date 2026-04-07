from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv


BACKEND_DIR = Path(__file__).resolve().parents[1]
PROJECT_DIR = BACKEND_DIR.parent

load_dotenv(BACKEND_DIR / ".env")
load_dotenv(PROJECT_DIR / ".env")


@dataclass(frozen=True)
class Settings:
    app_name: str = "Agri Claim AI Farm OS"
    app_version: str = "2.0.0"
    host: str = os.getenv("HOST", "0.0.0.0")
    port: int = int(os.getenv("PORT", "5001"))
    database_url: str = os.getenv(
        "DATABASE_URL",
        "postgresql://postgres:postgres@localhost:5432/agridb",
    )
    db_name: str = os.getenv("DB_NAME", "agridb")
    db_user: str = os.getenv("DB_USER", "postgres")
    db_password: str = os.getenv("DB_PASSWORD", "postgres")
    db_host: str = os.getenv("DB_HOST", "localhost")
    db_port: int = int(os.getenv("DB_PORT", "5432"))
    weather_api_key: str = os.getenv("WEATHER_API_KEY") or os.getenv("OPENWEATHER_API_KEY", "")
    gemini_api_key: str = os.getenv("GEMINI_API_KEY", "")
    uploads_dir: Path = PROJECT_DIR / "uploads"
    yolo_model_path: Path = PROJECT_DIR / "ai-service" / "best.pt"
    fallback_yolo_model_path: Path = PROJECT_DIR / "ai-service" / "yolov8n.pt"
    scheduler_hours: int = int(os.getenv("SCHEDULER_HOURS", "24"))
    cors_origins: tuple[str, ...] = (
        "http://localhost:3000",
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:5175",
        "http://localhost:5176",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
        "http://127.0.0.1:5175",
        "http://127.0.0.1:5176",
    )


settings = Settings()
