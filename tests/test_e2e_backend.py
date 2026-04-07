"""
End-to-End Test Suite for AgriClaim AI Backend
Tests all major components: Crop Recommendations, Disease Detection, Voice Assistant, etc.
"""

import json
import requests
from pathlib import Path
from datetime import datetime

BASE_URL = "http://localhost:8000"
AI_SERVICE_URL = "http://localhost:8001"
DEMO_FARM = "Test Farm E2E"
DEMO_LOCATION = "Chennai"
DEMO_CROP = "Paddy"

# Color codes for terminal output
GREEN = "\033[92m"
RED = "\033[91m"
YELLOW = "\033[93m"
RESET = "\033[0m"
BLUE = "\033[94m"


class TestResults:
    def __init__(self):
        self.passed = 0
        self.failed = 0
        self.tests = []

    def log_pass(self, test_name, response=None):
        self.passed += 1
        msg = f"{GREEN}✓ PASS{RESET}: {test_name}"
        if response:
            msg += f" → {response}"
        print(msg)
        self.tests.append(("PASS", test_name))

    def log_fail(self, test_name, error):
        self.failed += 1
        msg = f"{RED}✗ FAIL{RESET}: {test_name}"
        print(msg)
        print(f"  Error: {error}")
        self.tests.append(("FAIL", test_name, error))

    def summary(self):
        total = self.passed + self.failed
        print(f"\n{BLUE}{'='*60}{RESET}")
        print(f"{BLUE}TEST SUMMARY{RESET}")
        print(f"{BLUE}{'='*60}{RESET}")
        print(f"{GREEN}Passed: {self.passed}{RESET}/{total}")
        print(f"{RED}Failed: {self.failed}{RESET}/{total}")
        if self.failed == 0:
            print(f"\n{GREEN}🎉 ALL TESTS PASSED!{RESET}")
        else:
            print(f"\n{RED}⚠️  Some tests failed. Review above for details.{RESET}")
        print(f"{BLUE}{'='*60}{RESET}\n")


def test_health_checks(results):
    """Test: Service Health Checks"""
    print(f"\n{YELLOW}[1] TESTING HEALTH CHECKS{RESET}")

    # Test Backend Health
    try:
        resp = requests.get(f"{BASE_URL}/")
        if resp.status_code == 200:
            results.log_pass("Backend Health Check", resp.json()["app"])
        else:
            results.log_fail("Backend Health Check", f"Status {resp.status_code}")
    except Exception as e:
        results.log_fail("Backend Health Check", str(e))

    # Test AI Service Health
    try:
        resp = requests.get(f"{AI_SERVICE_URL}/")
        if resp.status_code == 200:
            results.log_pass("AI Service Health Check", resp.json()["status"])
        else:
            results.log_fail("AI Service Health Check", f"Status {resp.status_code}")
    except Exception as e:
        results.log_fail("AI Service Health Check", str(e))


def test_crop_recommendations(results):
    """Test: Crop Intelligence Agent"""
    print(f"\n{YELLOW}[2] TESTING CROP RECOMMENDATIONS{RESET}")

    payload = {
        "farm_name": DEMO_FARM,
        "location": DEMO_LOCATION,
        "farm_type": "field",
        "field_area_ha": 2.5,
        "crop_name": DEMO_CROP,
        "ph": 6.8,
        "rainfall_mm": 1200,
        "npk": {"N": 45, "P": 20, "K": 30}
    }

    try:
        resp = requests.post(f"{BASE_URL}/crop/predict", json=payload)
        if resp.status_code == 200:
            data = resp.json()
            if "topPick" in data and "crops" in data:
                top_crop = data["topPick"]
                confidence = data["crops"][0]["confidence"]
                results.log_pass(
                    "Crop Recommendation",
                    f"Top pick: {top_crop} ({confidence}% confidence)"
                )
                # Verify crop confidence range
                if 0 <= confidence <= 100:
                    results.log_pass("Crop Confidence Range", f"{confidence}% valid")
                else:
                    results.log_fail("Crop Confidence Range", f"Invalid: {confidence}%")
            else:
                results.log_fail("Crop Recommendation", "Missing fields in response")
        else:
            results.log_fail("Crop Recommendation", f"Status {resp.status_code}: {resp.text}")
    except Exception as e:
        results.log_fail("Crop Recommendation", str(e))


def test_fertilizer_planning(results):
    """Test: Fertilizer Planning Agent"""
    print(f"\n{YELLOW}[3] TESTING FERTILIZER PLANNING{RESET}")

    payload = {
        "farm_name": DEMO_FARM,
        "location": DEMO_LOCATION,
        "crop_name": DEMO_CROP,
        "growth_stage": "vegetative",
        "current_npk": {"N": 40, "P": 15, "K": 20}
    }

    try:
        resp = requests.post(f"{BASE_URL}/fertilizer/plan", json=payload)
        if resp.status_code == 200:
            data = resp.json()
            if "recommendations" in data and len(data["recommendations"]) > 0:
                rec = data["recommendations"][0]
                results.log_pass(
                    "Fertilizer Planning",
                    f"Stage: {rec.get('stage')}, Fertilizer: {rec.get('fertilizer_type')}"
                )
                # Verify required fields
                required = ["stage", "fertilizer_type", "quantity_kg_per_acre"]
                if all(k in rec for k in required):
                    results.log_pass("Fertilizer Plan Fields", "All required fields present")
                else:
                    results.log_fail("Fertilizer Plan Fields", "Missing required fields")
            else:
                results.log_fail("Fertilizer Planning", "No recommendations in response")
        else:
            results.log_fail("Fertilizer Planning", f"Status {resp.status_code}")
    except Exception as e:
        results.log_fail("Fertilizer Planning", str(e))


def test_lifecycle_generation(results):
    """Test: Lifecycle Planning Agent"""
    print(f"\n{YELLOW}[4] TESTING LIFECYCLE GENERATION{RESET}")

    payload = {
        "farm_name": DEMO_FARM,
        "location": DEMO_LOCATION,
        "farm_type": "field",
        "crop_name": DEMO_CROP,
        "sowing_date": "2024-06-15"
    }

    try:
        resp = requests.post(f"{BASE_URL}/lifecycle/generate", json=payload)
        if resp.status_code == 200:
            data = resp.json()
            if "timeline" in data and len(data["timeline"]) > 0:
                timeline = data["timeline"]
                total_days = data.get("total_duration_days", 0)
                results.log_pass(
                    "Lifecycle Generation",
                    f"{len(timeline)} tasks over {total_days} days"
                )
                # Verify timeline structure
                first_task = timeline[0]
                required = ["day", "stage", "task", "duration_days"]
                if all(k in first_task for k in required):
                    results.log_pass("Lifecycle Timeline Structure", "Valid format")
                else:
                    results.log_fail("Lifecycle Timeline Structure", "Invalid format")
            else:
                results.log_fail("Lifecycle Generation", "No timeline in response")
        else:
            results.log_fail("Lifecycle Generation", f"Status {resp.status_code}")
    except Exception as e:
        results.log_fail("Lifecycle Generation", str(e))


def test_weather_service(results):
    """Test: Weather Service"""
    print(f"\n{YELLOW}[5] TESTING WEATHER SERVICE{RESET}")

    try:
        resp = requests.get(f"{BASE_URL}/weather?location={DEMO_LOCATION}")
        if resp.status_code == 200:
            data = resp.json()
            if "temperature" in data or "temp" in data or "main" in data:
                results.log_pass(
                    "Weather Service",
                    f"Location: {DEMO_LOCATION}, Data received"
                )
            else:
                results.log_fail("Weather Service", "Unexpected response format")
        else:
            results.log_fail("Weather Service", f"Status {resp.status_code}")
    except Exception as e:
        results.log_fail("Weather Service", str(e))


def test_assistant_chat(results):
    """Test: AI Assistant Chatbox"""
    print(f"\n{YELLOW}[6] TESTING AI ASSISTANT CHATBOX{RESET}")

    payload = {
        "message": "How do I handle paddy leaf blast?",
        "farm_name": DEMO_FARM,
        "location": DEMO_LOCATION,
        "crop_name": DEMO_CROP
    }

    try:
        resp = requests.post(f"{BASE_URL}/assistant/chat", json=payload)
        if resp.status_code == 200:
            data = resp.json()
            if "reply" in data and len(data["reply"]) > 0:
                reply_preview = data["reply"][:100] + "..."
                results.log_pass(
                    "Assistant Chat",
                    reply_preview
                )
                # Verify language detection
                if "detectedLanguage" in data:
                    results.log_pass("Language Detection", data["detectedLanguage"])
                else:
                    results.log_fail("Language Detection", "Not in response")
            else:
                results.log_fail("Assistant Chat", "Empty reply")
        else:
            results.log_fail("Assistant Chat", f"Status {resp.status_code}: {resp.text}")
    except Exception as e:
        results.log_fail("Assistant Chat", str(e))


def test_multilingual_support(results):
    """Test: Multilingual Support"""
    print(f"\n{YELLOW}[7] TESTING MULTILINGUAL SUPPORT{RESET}")

    test_messages = [
        ("நான் பூண்டு சாகுபடி பற்றி தெரிய விரும்புகிறேன்", "Tamil"),
        ("मुझे दलहन की खेती के बारे में जानना है", "Hindi"),
        ("I want to know about rice cultivation", "English"),
    ]

    for message, lang in test_messages:
        payload = {
            "message": message,
            "farm_name": DEMO_FARM,
            "location": DEMO_LOCATION,
            "crop_name": DEMO_CROP
        }
        try:
            resp = requests.post(f"{BASE_URL}/assistant/chat", json=payload)
            if resp.status_code == 200:
                data = resp.json()
                detected_lang = data.get("detectedLanguage", "Unknown")
                if len(data.get("reply", "")) > 0:
                    results.log_pass(
                        f"Multilingual ({lang})",
                        f"Detected: {detected_lang}"
                    )
                else:
                    results.log_fail(f"Multilingual ({lang})", "Empty response")
            else:
                results.log_fail(f"Multilingual ({lang})", f"Status {resp.status_code}")
        except Exception as e:
            results.log_fail(f"Multilingual ({lang})", str(e))


def test_dashboard_overview(results):
    """Test: Dashboard Overview"""
    print(f"\n{YELLOW}[8] TESTING DASHBOARD OVERVIEW{RESET}")

    try:
        resp = requests.get(f"{BASE_URL}/dashboard/overview?farm_name={DEMO_FARM}")
        if resp.status_code == 200:
            data = resp.json()
            required_keys = ["farm_name"]
            if all(k in data for k in required_keys):
                results.log_pass(
                    "Dashboard Overview",
                    f"Farm: {data.get('farm_name')}"
                )
                # Check for notifications
                if "notifications" in data:
                    count = len(data["notifications"])
                    results.log_pass("Dashboard Notifications", f"{count} alerts")
                # Check for weather
                if "weather" in data:
                    results.log_pass("Dashboard Weather", "Weather data present")
                # Check for tasks
                if "today_tasks" in data:
                    tasks = len(data["today_tasks"])
                    results.log_pass("Dashboard Tasks", f"{tasks} tasks today")
            else:
                results.log_fail("Dashboard Overview", "Missing required fields")
        else:
            results.log_fail("Dashboard Overview", f"Status {resp.status_code}")
    except Exception as e:
        results.log_fail("Dashboard Overview", str(e))


def test_automation_status(results):
    """Test: Automation Status"""
    print(f"\n{YELLOW}[9] TESTING AUTOMATION STATUS{RESET}")

    try:
        resp = requests.get(f"{BASE_URL}/automation/status?farm_name={DEMO_FARM}")
        if resp.status_code == 200:
            data = resp.json()
            if "status" in data or "enabled" in data:
                results.log_pass("Automation Status", str(data)[:100])
            else:
                results.log_fail("Automation Status", "No status in response")
        else:
            results.log_fail("Automation Status", f"Status {resp.status_code}")
    except Exception as e:
        results.log_fail("Automation Status", str(e))


def test_notifications(results):
    """Test: Notifications Endpoint"""
    print(f"\n{YELLOW}[10] TESTING NOTIFICATIONS{RESET}")

    try:
        resp = requests.get(f"{BASE_URL}/notifications?farm_name={DEMO_FARM}")
        if resp.status_code == 200:
            data = resp.json()
            if "alerts" in data or "items" in data:
                alerts = data.get("alerts", [])
                results.log_pass(
                    "Notifications",
                    f"{len(alerts)} alerts"
                )
            else:
                results.log_fail("Notifications", "No alerts in response")
        else:
            results.log_fail("Notifications", f"Status {resp.status_code}")
    except Exception as e:
        results.log_fail("Notifications", str(e))


def run_all_tests():
    """Execute all test suites"""
    print(f"\n{BLUE}{'='*60}{RESET}")
    print(f"{BLUE}AgriClaim AI - END-TO-END TEST SUITE{RESET}")
    print(f"{BLUE}{'='*60}{RESET}")
    print(f"Backend URL: {BASE_URL}")
    print(f"AI Service URL: {AI_SERVICE_URL}")
    print(f"Test Farm: {DEMO_FARM}")
    print(f"Timestamp: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")

    results = TestResults()

    test_health_checks(results)
    test_crop_recommendations(results)
    test_fertilizer_planning(results)
    test_lifecycle_generation(results)
    test_weather_service(results)
    test_assistant_chat(results)
    test_multilingual_support(results)
    test_dashboard_overview(results)
    test_automation_status(results)
    test_notifications(results)

    results.summary()

    # Save results to file
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    results_file = f"test_results_{timestamp}.txt"
    with open(results_file, "w") as f:
        f.write(f"AgriClaim AI - Test Results\n")
        f.write(f"Timestamp: {datetime.now()}\n")
        f.write(f"Passed: {results.passed}\n")
        f.write(f"Failed: {results.failed}\n")
        f.write(f"\nDetails:\n")
        for test in results.tests:
            f.write(f"{test}\n")
    print(f"Results saved to: {results_file}\n")


if __name__ == "__main__":
    run_all_tests()
