from __future__ import annotations

import json

from backend.config import settings

try:
    import google.generativeai as genai
except ImportError:  # pragma: no cover
    genai = None


class GeminiService:
    def __init__(self) -> None:
        self.enabled = bool(settings.gemini_api_key and genai)
        if self.enabled:
            genai.configure(api_key=settings.gemini_api_key)
            self.model = genai.GenerativeModel("gemini-2.0-flash")
        else:
            self.model = None

    def generate_json(self, prompt: str, fallback: dict) -> dict:
        if not self.model:
            return fallback
        try:
            response = self.model.generate_content(prompt)
            text = (response.text or "").replace("```json", "").replace("```", "").strip()
            return json.loads(text)
        except Exception:
            return fallback

    def chat(self, prompt: str, fallback: str) -> str:
        if not self.model:
            return fallback
        try:
            response = self.model.generate_content(prompt)
            return response.text.strip()
        except Exception:
            return fallback
