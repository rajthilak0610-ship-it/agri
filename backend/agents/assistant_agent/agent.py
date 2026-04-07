from __future__ import annotations

from backend.services.assistant_service import AssistantService


class AssistantAgent:
    def __init__(self, assistant_service: AssistantService):
        self.assistant_service = assistant_service

    def run(self, payload: dict) -> dict:
        return self.assistant_service.chat(payload)
