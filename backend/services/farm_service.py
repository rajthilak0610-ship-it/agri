from __future__ import annotations

from datetime import date

from sqlalchemy.orm import Session

from backend.models import Crop, Farm, User


class FarmService:
    def __init__(self, db: Session):
        self.db = db

    def get_or_create_default_farm(
        self,
        farm_name: str,
        location: str,
        farm_type: str = "field",
        field_area_ha: float = 1.0,
        crop_name: str | None = None,
    ) -> tuple[Farm, Crop | None]:
        user = self.db.query(User).filter(User.email == "demo@agriclaim.local").first()
        if not user:
            user = User(email="demo@agriclaim.local", name="Agri Claim Demo User")
            self.db.add(user)
            self.db.flush()

        farm = self.db.query(Farm).filter(Farm.name == farm_name).first()
        if not farm:
            farm = Farm(
                user_id=user.id,
                name=farm_name,
                location=location,
                farm_type=farm_type,
                field_area_ha=field_area_ha,
            )
            self.db.add(farm)
            self.db.flush()
        else:
            farm.location = location
            farm.farm_type = farm_type
            farm.field_area_ha = field_area_ha

        crop = None
        if crop_name:
            crop = (
                self.db.query(Crop)
                .filter(Crop.farm_id == farm.id, Crop.crop_name.ilike(crop_name))
                .order_by(Crop.created_at.desc())
                .first()
            )
            if not crop:
                crop = Crop(farm_id=farm.id, crop_name=crop_name, stage="planning", sowing_date=date.today())
                self.db.add(crop)
                self.db.flush()
            else:
                crop.status = "active"

        self.db.commit()
        self.db.refresh(farm)
        return farm, crop
