from __future__ import annotations

import json
import google.generativeai as genai
from backend.config import settings
from PIL import Image
import io

class CropTimelineAgent:
    """
    AI Agent for generating and validating crop lifecycle timelines.
    Uses Gemini Multimodal for reasoning and vision.
    """

    def __init__(self):
        if not settings.gemini_api_key:
            raise ValueError("GEMINI_API_KEY not found in settings")
        genai.configure(api_key=settings.gemini_api_key)
        self.model = genai.GenerativeModel('gemini-2.0-flash')

    def generate_timeline(self, crop_name: str, soil_data: str, location: str, planting_date: str) -> dict:
        """
        Generate a structured JSON timeline based on crop and environmental data.
        """
        prompt = f"""
        You are a senior agronomist AI. Your goal is to guide a farmer through a complete crop lifecycle.
        Input:
        - Crop: {crop_name}
        - Soil: {soil_data}
        - Location: {location}
        - Planting Date: {planting_date}

        Generate a scientifically accurate, daily farming schedule.
        Return a JSON object with this EXACT structure:
        {{
          "crop": "{crop_name}",
          "total_days": 120,
          "stages": [
            {{
              "stage": "Preparation & Sowing",
              "start_day": 1,
              "end_day": 14,
              "daily_tasks": [
                {{
                  "day": 1,
                  "task": "Clean field and adjust soil pH if necessary",
                  "irrigation": "Pre-sowing irrigation to field capacity",
                  "fertilizer": "Basal dose of NPK (20-10-10)",
                  "expected_visual": "Clean, moist soil bed"
                }}
              ]
            }}
          ]
        }}
        Ensure the 'stages' cover the entire lifecycle from seed to harvest.
        Each stage must contain representative 'daily_tasks' for key days.
        The instruction must be actionable for a farmer.
        Return ONLY the raw JSON. No markdown formatting.
        """
        try:
            response = self.model.generate_content(prompt)
            text = response.text.strip()
            # Remove any markdown wrapping if present
            if text.startswith("```"):
                lines = text.splitlines()
                if lines[0].startswith("```json"):
                    text = "\n".join(lines[1:-1])
                else:
                    text = "\n".join(lines[1:-1])
            
            return json.loads(text.strip())
        except Exception as e:
            print(f"Error generating timeline: {e}")
            # Fallback structure
            return {
                "crop": crop_name,
                "total_days": 120,
                "stages": [
                    {
                        "stage": "Initial Care",
                        "start_day": 1,
                        "end_day": 30,
                        "daily_tasks": [
                            {"day": 1, "task": "Check soil moisture", "irrigation": "Maintain level", "fertilizer": "None", "expected_visual": "Seedlings emerging"}
                        ]
                    }
                ],
                "error": str(e)
            }

    def validate_photo(self, image_data: bytes, stage: str, task: str) -> dict:
        """
        Analyze a photo to validate crop progress and task execution.
        """
        try:
            img = Image.open(io.BytesIO(image_data))
            prompt = f"""
            Identify the state of the crop from this photograph. 
            Context:
            - Current Stage: {stage}
            - Current Task: {task}

            Goals:
            1. Validate if the growth matches the expected stage.
            2. Identify any visible pests, diseases (fungal, bacterial, viral).
            3. Verify if the recent task (e.g., irrigation, weeding) appears to have been done correctly.

            Return a strict JSON object:
            {{
              "status": "correct" | "needs_adjustment" | "disease_risk",
              "correction_message": "Short, clear advice for the farmer.",
              "timeline_adjustment": "None" | "Shift next task by +N days"
            }}
            Return ONLY the raw JSON.
            """
            response = self.model.generate_content([prompt, img])
            text = response.text.strip()
            if text.startswith("```"):
                lines = text.splitlines()
                if lines[0].startswith("```json"):
                    text = "\n".join(lines[1:-1])
                else:
                    text = "\n".join(lines[1:-1])
            return json.loads(text.strip())
        except Exception as e:
            print(f"Error validating photo: {e}")
            return {
                "status": "error",
                "correction_message": "Could not analyze image. Please try again.",
                "timeline_adjustment": "None"
            }
