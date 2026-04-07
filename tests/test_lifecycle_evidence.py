import requests
import json
from datetime import date
from pathlib import Path

BASE_URL = "http://localhost:8000"
DEMO_FARM = "Test Farm Validation"
DEMO_LOCATION = "Chennai"
DEMO_CROP = "Paddy"
IMAGE_PATH = Path("tests/test_disease.png")

def run_test():
    print("1. Generating Lifecycle...")
    payload = {
        "farm_name": DEMO_FARM,
        "location": DEMO_LOCATION,
        "farm_type": "field",
        "crop_name": DEMO_CROP,
        "sowing_date": date.today().isoformat(),
        "duration_days": 120
    }
    resp = requests.post(f"{BASE_URL}/lifecycle/generate", json=payload)
    if resp.status_code != 200:
        print("Failed to generate lifecycle:", resp.text)
        return
    data = resp.json()
    timeline = data.get("timeline", [])
    if not timeline:
        print("No timeline generated")
        return
    
    first_task = timeline[0]
    task_title = first_task.get("stage", "Land preparation")
    task_date = first_task.get("date", date.today().isoformat())
    
    print(f"2. Submitting evidence for task: '{task_title}' on {task_date}...")
    if not IMAGE_PATH.exists():
        print(f"Test image not found at {IMAGE_PATH}")
        return
    
    with open(IMAGE_PATH, "rb") as f:
        files = {"image": ("test_disease.png", f, "image/png")}
        data = {
            "farm_name": DEMO_FARM,
            "location": DEMO_LOCATION,
            "crop_name": DEMO_CROP,
            "task_title": task_title,
            "task_date": task_date,
            "farmer_note": "Just checking if my prep looks good."
        }
        submit_resp = requests.post(f"{BASE_URL}/timeline/task/submit", files=files, data=data)
    
    print("Submit Response:", submit_resp.status_code)
    try:
        submit_data = submit_resp.json()
        print(json.dumps(submit_data, indent=2))
        verdict = submit_data.get("verdict")
        print("VERDICT:", verdict)
    except Exception as e:
        print("Could not parse json:", submit_resp.text)

    print("\n3. Checking today's timeline for updated status...")
    today_resp = requests.get(f"{BASE_URL}/timeline/today?farm_name={DEMO_FARM}")
    if today_resp.status_code == 200:
        today_data = today_resp.json()
        print(json.dumps(today_data, indent=2))
    else:
        print("Failed to get today's timeline")

if __name__ == "__main__":
    run_test()
