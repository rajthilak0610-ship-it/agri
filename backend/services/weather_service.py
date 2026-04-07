from __future__ import annotations

import requests

from backend.config import settings


class WeatherService:
    def fetch_live_weather(self, location: str) -> dict:
        if not settings.weather_api_key:
            return {
                "location": location,
                "weatherSummary": "Weather API key missing. Using fallback advisory.",
                "alertLevel": 25,
                "temperature": 25,
                "main": {"temp": 25},
                "weather": {"description": "unknown"},
            }

        response = requests.get(
            "https://api.openweathermap.org/data/2.5/weather",
            params={"q": location, "appid": settings.weather_api_key, "units": "metric"},
            timeout=20,
        )
        response.raise_for_status()
        data = response.json()
        rainfall = (data.get("rain") or {}).get("1h", 0) or (data.get("rain") or {}).get("3h", 0) or 0
        alert_level = 30
        if rainfall > 5:
            alert_level = 70
        elif data.get("main", {}).get("temp", 0) > 35:
            alert_level = 65
        return {
            "location": f"{data.get('name', location)}, {data.get('sys', {}).get('country', '')}".strip(", "),
            "weatherSummary": f"{data.get('weather', [{}])[0].get('description', 'clear')} at {data.get('main', {}).get('temp', 'NA')} C with humidity {data.get('main', {}).get('humidity', 'NA')}%.",
            "alertLevel": alert_level,
            "temperature": data.get("main", {}).get("temp"),
            "weather": {
                "temperatureC": data.get("main", {}).get("temp"),
                "humidity": data.get("main", {}).get("humidity"),
                "windSpeed": data.get("wind", {}).get("speed"),
                "description": data.get("weather", [{}])[0].get("description", ""),
                "rainfall": rainfall,
            },
        }
