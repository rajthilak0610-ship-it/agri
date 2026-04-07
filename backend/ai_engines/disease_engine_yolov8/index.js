const axios = require("axios");
const FormData = require("form-data");
const fs = require("fs");
const { getModel, parseGeminiJson, AGRIMIND_SYSTEM_PROMPT } = require("../../services/geminiService");

const YOLO_URL = process.env.YOLO_SERVICE_URL || "http://127.0.0.1:8001/predict";

/**
 * YOLOv8 leaf/crop disease detection + Gemini agriculture Lens-style explanation.
 */
async function analyzeLeafImage(filePath, options = {}) {
    const { mimeType = "image/jpeg", note = "" } = options;

    const form = new FormData();
    form.append("file", fs.createReadStream(filePath));

    let yoloPredictions = [];
    let yoloError = null;
    try {
        const response = await axios.post(YOLO_URL, form, {
            headers: form.getHeaders(),
            timeout: 30000,
        });
        const preds = response.data?.predictions || [];
        yoloPredictions = Array.isArray(preds) ? preds.filter((p) => (p.confidence || 0) > 0.35) : [];
    } catch (e) {
        yoloError = e.message;
    }

    const model = getModel();
    let geminiPart = {};
    if (model) {
        const imageBuffer = fs.readFileSync(filePath);
        const base64Image = imageBuffer.toString("base64");
        const visionPrompt = `YOLO detections (if any): ${JSON.stringify(yoloPredictions)}
User note: ${note}
Return JSON only:
{
  "plantName":"string",
  "diseaseDetection":"string",
  "affectedAreaExplanation":"string",
  "treatment":"string",
  "prevention":"string",
  "severityScore": 0-100,
  "cropHealthScore": 0-100
}
Align explanation with bounding-box disease focus (Google Lens style for farmers).`;

        const result = await model.generateContent({
            systemInstruction: { parts: [{ text: AGRIMIND_SYSTEM_PROMPT }] },
            contents: [
                {
                    role: "user",
                    parts: [{ text: visionPrompt }, { inlineData: { mimeType, data: base64Image } }],
                },
            ],
        });
        const raw = result?.response?.text?.() || "";
        geminiPart = parseGeminiJson(raw) || {};
    }

    const severity = Number.isFinite(geminiPart.severityScore) ? geminiPart.severityScore : 50;
    const health = Number.isFinite(geminiPart.cropHealthScore) ? geminiPart.cropHealthScore : Math.max(0, 100 - severity);

    return {
        yolo: { predictions: yoloPredictions, error: yoloError },
        plantName: geminiPart.plantName || "Unknown",
        diseaseDetection: geminiPart.diseaseDetection || (yoloPredictions[0]?.class ?? "See regions"),
        affectedAreaExplanation: geminiPart.affectedAreaExplanation || "",
        treatment: geminiPart.treatment || "",
        prevention: geminiPart.prevention || "",
        severityScore: severity,
        cropHealthScore: health,
        highlights: yoloPredictions.map((p) => ({
            class: p.class,
            confidence: p.confidence,
            bbox: p.bbox,
        })),
    };
}

module.exports = { analyzeLeafImage };
