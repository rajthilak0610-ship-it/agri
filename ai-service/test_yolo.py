from ultralytics import YOLO
import torch

print(f"Torch version: {torch.__version__}")
try:
    print("Attempting to load YOLOv8n...")
    model = YOLO("yolov8n.pt")
    print("Success!")
except Exception as e:
    print(f"Failed: {e}")
    import traceback
    traceback.print_exc()
