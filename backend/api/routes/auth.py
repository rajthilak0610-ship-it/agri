from __future__ import annotations
from uuid import uuid4
from fastapi import APIRouter, Depends, Header
from pydantic import BaseModel
from sqlalchemy.orm import Session
from backend.api.deps import get_db

router = APIRouter()

class UserCreateRequest(BaseModel):
    name: str
    farming_experience: str = "experienced"
    latitude: float | None = None
    longitude: float | None = None
    location_name: str | None = None

@router.get("/auth/me")
async def get_me(authorization: str | None = Header(None)):
    """
    Mock /me endpoint to unblock the frontend dashboard.
    Returns a default user profile.
    """
    return {
        "user": {
            "id": "demo-user-id-12345",
            "name": "Agri Claim User",
            "email": "demo@agriclaim.local",
            "farming_experience": "experienced",
            "is_setup_completed": True,
            "location_name": "Chennai",
            "latitude": 13.0827,
            "longitude": 80.2707
        }
    }

@router.post("/auth/create-user")
async def create_user(payload: UserCreateRequest):
    """
    Mock /create-user endpoint to unblock the frontend setup/login.
    """
    user_id = str(uuid4())
    return {
        "success": True,
        "token": f"mock-token-{user_id}",
        "user": {
            "id": user_id,
            "name": payload.name,
            "farming_experience": payload.farming_experience,
            "is_setup_completed": True,
            "location_name": payload.location_name,
            "latitude": payload.latitude,
            "longitude": payload.longitude
        }
    }
