from fastapi import FastAPI, UploadFile, File
from ultralytics import YOLO
import shutil, os, uuid

app = FastAPI()

model = YOLO("best.pt")

@app.get("/")
def health():
    return {"status": "AI service running"}

@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    filename = f"{uuid.uuid4()}.jpg"
    with open(filename, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    results = model(filename)
    predictions = []
    for r in results:
        for box in r.boxes:
            predictions.append({
                "class": model.names[int(box.cls)],
                "confidence": float(box.conf),
                "bbox": box.xyxy.tolist()[0]
            })

    os.remove(filename)

    return {
        "count": len(predictions),
        "predictions": predictions
    }
