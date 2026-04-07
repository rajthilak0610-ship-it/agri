from __future__ import annotations

FERTILIZER_ADVICE = {
    "NHigh": [
        "Reduce high-nitrogen inputs for the next cycle.",
        "Use green mulch and avoid blanket urea application.",
    ],
    "NLow": [
        "Apply nitrogen in split doses rather than one heavy dose.",
        "Use composted manure or urea according to stage demand.",
    ],
    "PHigh": [
        "Avoid phosphorus-heavy blends in the next application window.",
        "Focus on balanced fertilizers and irrigation management.",
    ],
    "PLow": [
        "Add phosphorus through basal dose or rock phosphate.",
        "Maintain pH between 6.0 and 7.0 for better uptake.",
    ],
    "KHigh": [
        "Pause potash-heavy inputs and use balanced micronutrient support.",
        "Use irrigation and organic matter to rebalance nutrient uptake.",
    ],
    "KLow": [
        "Add muriate of potash or sulphate of potash in measured doses.",
        "Supplement with banana compost or potash-rich amendments.",
    ],
}


DISEASE_LIBRARY = {
    "bacterial_spot": {
        "plant_name": "Pepper / Tomato",
        "treatment": "Use copper-based bactericide, improve airflow, and avoid handling wet plants.",
        "prevention": "Use certified seedlings, sanitize tools, and avoid overhead irrigation.",
        "explanation": "Leaf lesions and spotting suggest bacterial infection expanding under humid conditions.",
    },
    "early_blight": {
        "plant_name": "Tomato / Potato",
        "treatment": "Start preventive fungicide spray and remove heavily infected leaves.",
        "prevention": "Rotate crops, avoid wet foliage, and maintain balanced nutrition.",
        "explanation": "Brown concentric lesions indicate fungal pressure that can spread quickly after rain.",
    },
    "late_blight": {
        "plant_name": "Tomato / Potato",
        "treatment": "Apply recommended systemic fungicide immediately and isolate infected areas.",
        "prevention": "Use disease-free seed material and avoid prolonged leaf wetness.",
        "explanation": "Water-soaked or rapidly expanding lesions point to high-risk blight progression.",
    },
    "healthy": {
        "plant_name": "Crop",
        "treatment": "No urgent treatment required. Continue observation and balanced crop care.",
        "prevention": "Maintain scouting, irrigation hygiene, and nutrition discipline.",
        "explanation": "The plant appears healthy with no meaningful disease pressure in the detected regions.",
    },
}


CROP_PROFILES = {
    "paddy": {"ph": (5.0, 7.0), "rainfall": (900, 1800), "duration_days": 120},
    "maize": {"ph": (5.8, 7.5), "rainfall": (500, 900), "duration_days": 110},
    "cotton": {"ph": (5.8, 8.0), "rainfall": (500, 900), "duration_days": 160},
    "tomato": {"ph": (6.0, 7.5), "rainfall": (400, 800), "duration_days": 100},
    "groundnut": {"ph": (6.0, 7.5), "rainfall": (500, 1000), "duration_days": 115},
    "banana": {"ph": (6.0, 7.5), "rainfall": (1000, 2500), "duration_days": 300},
}
