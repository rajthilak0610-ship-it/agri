from __future__ import annotations

from collections.abc import Generator

from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from backend.config import settings


class Base(DeclarativeBase):
    pass


engine = create_engine(settings.database_url, pool_pre_ping=True, future=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)


def get_db() -> Generator:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def validate_connection() -> dict:
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))
    return {"database_url": settings.database_url, "status": "connected"}


def init_database() -> None:
    from backend.models import all_models  # noqa: F401

    Base.metadata.create_all(bind=engine)
