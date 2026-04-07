from __future__ import annotations

import re
from pathlib import Path

from pypdf import PdfReader
from sqlalchemy.orm import Session

from backend.models import SoilReport
from backend.services.farm_service import FarmService
from backend.services.lifecycle_service import LifecycleService


class SoilService:
    def __init__(self, db: Session):
        self.db = db
        self.farm_service = FarmService(db)
        self.lifecycle_service = LifecycleService(db)

    def extract_text(self, file_path: Path) -> str:
        if file_path.suffix.lower() == ".pdf":
            reader = PdfReader(str(file_path))
            return "\n".join(page.extract_text() or "" for page in reader.pages).strip()
        return file_path.read_text(encoding="utf-8", errors="ignore")

    def parse_metrics(self, text: str) -> dict:
        patterns = {
            "N": r"\bN(?:itrogen)?\D{0,5}(\d+(?:\.\d+)?)",
            "P": r"\bP(?:hosphorus)?\D{0,5}(\d+(?:\.\d+)?)",
            "K": r"\bK(?:Potassium)?\D{0,5}(\d+(?:\.\d+)?)",
            "ph": r"\bpH\D{0,5}(\d+(?:\.\d+)?)",
            "organic_matter_pct": r"\borganic(?:\s+matter)?\D{0,8}(\d+(?:\.\d+)?)",
        }
        parsed = {}
        for key, pattern in patterns.items():
            match = re.search(pattern, text, re.IGNORECASE)
            if match:
                parsed[key] = float(match.group(1))
        return parsed

    def create_soil_report(self, farm_name: str, location: str, farm_type: str, file_name: str, text: str) -> SoilReport:
        farm, _ = self.farm_service.get_or_create_default_farm(farm_name, location, farm_type)
        metrics = self.parse_metrics(text)
        soil_report = SoilReport(
            farm_id=farm.id,
            report_text=text,
            file_name=file_name,
            npk_json={k: metrics.get(k) for k in ("N", "P", "K") if k in metrics},
            ph=metrics.get("ph"),
            organic_matter_pct=metrics.get("organic_matter_pct"),
        )
        self.db.add(soil_report)
        self.db.commit()
        self.db.refresh(soil_report)
        crop_name = farm.name.split("-")[-1].strip() if "-" in farm.name else "Paddy"
        self.lifecycle_service.ensure_timeline(farm_name, location, farm_type, crop_name)
        return soil_report
