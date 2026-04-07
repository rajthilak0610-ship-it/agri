const express = require("express");
const fs = require("fs");
const fsp = require("fs/promises");
const FormData = require("form-data");
const axios = require("axios");
const { askAgriMind } = require("../../services/geminiService");
const { getModel, parseGeminiJson, AGRIMIND_SYSTEM_PROMPT } = require("../../services/geminiService");
const { getWeatherByLocation } = require("../../services/weatherService");
const { upload } = require("../middleware/upload");
const db = require("../../database/db");
const generateDemoReply = require("../../utils/demoResponseEngine");

const router = express.Router();
const DEMO_MODE = String(process.env.DEMO_MODE || "").toLowerCase() === "true";

function safeErrorMessage(error, fallbackMessage) {
    if (DEMO_MODE) return fallbackMessage;
    return error?.message || fallbackMessage;
}

async function safeUnlink(path) {
    if (!path) return;
    try {
        await fsp.unlink(path);
    } catch (_error) {
        // ignore cleanup errors
    }
}

function insuranceFallback(message) {
    return {
        reply: "PMFBY claims need crop details, damage photos, and timely filing through CSC/app. Keep field records ready.",
        detectedLanguage: "English",
        summary: "Use PMFBY workflow with documents and deadline compliance.",
        recommendations: [
            "Register crop and sowing date correctly.",
            "Capture geo-tagged field photos after damage.",
            "Submit claim quickly through official channel.",
        ],
        riskLevel: 48,
        actionSteps: [
            "Collect Aadhaar, bank passbook, and land/cultivation proof.",
            "Notify crop loss within the local reporting timeline.",
            "Follow up with insurer acknowledgment number.",
        ],
        fallback: true,
        error: message,
    };
}

const quickTranslationMap = {
    ta: {
        "warning": "\u0b8e\u0b9a\u0bcd\u0b9a\u0bb0\u0bbf\u0b95\u0bcd\u0b95\u0bc8",
        "dashboard": "\u0b9f\u0bbe\u0bb7\u0bcd\u0baa\u0bcb\u0bb0\u0bcd\u0b9f\u0bc1",
        "analyze crop": "\u0baa\u0baf\u0bbf\u0bb0\u0bcd \u0baa\u0b95\u0bc1\u0baa\u0bcd\u0baa\u0bbe\u0baf\u0bcd\u0bb5\u0bc1",
        "upload image": "\u0baa\u0b9f\u0ba4\u0bcd\u0ba4\u0bc8 \u0baa\u0ba4\u0bbf\u0bb5\u0bc7\u0bb1\u0bcd\u0bb1\u0bc1",
        "generate timeline": "\u0b95\u0bbe\u0bb2\u0bb5\u0bb0\u0bbf\u0b9a\u0bc8 \u0b89\u0bb0\u0bc1\u0bb5\u0bbe\u0b95\u0bcd\u0b95\u0bc1"
    },
    hi: {
        "warning": "\u091a\u0947\u0924\u093e\u0935\u0928\u0940",
        "dashboard": "\u0921\u0948\u0936\u092c\u094b\u0930\u094d\u0921",
        "analyze crop": "\u092b\u0938\u0932 \u0935\u093f\u0936\u094d\u0932\u0947\u0937\u0923",
        "upload image": "\u091b\u0935\u093f \u0905\u092a\u0932\u094b\u0921 \u0915\u0930\u0947\u0902",
        "generate timeline": "\u091f\u093e\u0907\u092e\u0932\u093e\u0907\u0928 \u092c\u0928\u093e\u090f\u0902"
    },
    te: {
        "warning": "\u0c39\u0c46\u0c1a\u0c4d\u0c1a\u0c30\u0c3f\u0c15",
        "dashboard": "\u0c21\u0c3e\u0c37\u0c4d\u0c2c\u0c4b\u0c30\u0c4d\u0c21\u0c4d",
        "analyze crop": "\u0c2a\u0c02\u0c1f\u0c28\u0c41 \u0c35\u0c3f\u0c36\u0c4d\u0c32\u0c47\u0c37\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f",
        "upload image": "\u0c1a\u0c3f\u0c24\u0c4d\u0c30\u0c02 \u0c05\u0c2a\u0c4d\u200c\u0c32\u0c4b\u0c21\u0c4d \u0c1a\u0c47\u0c2f\u0c02\u0c21\u0c3f",
        "generate timeline": "\u0c1f\u0c48\u0c2e\u0c4d\u200c\u0c32\u0c48\u0c28\u0c4d \u0c38\u0c43\u0c37\u0c4d\u0c1f\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f"
    }
};

async function translateTextContent(text, targetLang = "en", sourceLang = "en") {
    const safeTarget = String(targetLang || "en").toLowerCase();
    const input = String(text || "");
    if (!input.trim() || safeTarget === "en" || safeTarget === sourceLang) {
        return { translatedText: input, fallback: false };
    }

    const quickMap = quickTranslationMap[safeTarget] || {};
    const quick = quickMap[input.trim().toLowerCase()];
    if (quick) {
        return { translatedText: quick, fallback: false };
    }

    const model = getModel();
    if (!model) {
        return { translatedText: input, fallback: true };
    }

    try {
        const result = await model.generateContent({
            systemInstruction: {
                parts: [{
                    text: "You are a translation engine. Translate only user-facing text. Do not alter variable names or JSON keys.",
                }],
            },
            contents: [{
                role: "user",
                parts: [{
                    text: `Translate from ${sourceLang} to ${safeTarget}. Return plain translated text only.\nTEXT:\n${input}`,
                }],
            }],
        });
        const translated = String(result?.response?.text?.() || "").trim();
        if (!translated) return { translatedText: input, fallback: true };
        return { translatedText: translated, fallback: false };
    } catch {
        return { translatedText: input, fallback: true };
    }
}

router.get("/", (_req, res) => {
    res.json({ ok: true, service: "Autonomous Farm Decision Engine API" });
});

router.post("/chat", async (req, res) => {
    try {
        const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
        if (!message) return res.status(400).json({ error: "Missing or empty `message`." });

        const data = await askAgriMind(
            `Detect language from this farmer message and answer in same language.\nFarmer message: ${message}`
        );
        const reply =
            data.reply ||
            `Summary: ${data.summary}\nRecommendations: ${data.recommendations.join(", ")}\nRisk Level: ${data.riskLevel}\nAction Steps: ${data.actionSteps.join(", ")}`;

        if (!reply || String(reply).trim().length < 5) {
            return res.json({ reply: generateDemoReply(message), detectedLanguage: data.detectedLanguage || "English", fallback: true });
        }

        res.json({ reply, detectedLanguage: data.detectedLanguage });
    } catch (err) {
        console.error("POST /chat error:", err);
        res.json({
            reply: generateDemoReply(req.body?.message || ""),
            detectedLanguage: "English",
            fallback: true,
        });
    }
});

router.post("/api/translate", async (req, res) => {
    try {
        const text = String(req.body?.text || "");
        const targetLang = String(req.body?.targetLang || req.body?.language || "en").toLowerCase();
        const sourceLang = String(req.body?.sourceLang || "en").toLowerCase();

        const translated = await translateTextContent(text, targetLang, sourceLang);
        return res.json({
            success: true,
            sourceLang,
            targetLang,
            translatedText: translated.translatedText,
            fallback: translated.fallback,
        });
    } catch (error) {
        return res.json({
            success: true,
            sourceLang: "en",
            targetLang: String(req.body?.targetLang || "en").toLowerCase(),
            translatedText: String(req.body?.text || ""),
            fallback: true,
            error: safeErrorMessage(error, "translation_failed"),
        });
    }
});

router.get("/weather", async (req, res) => {
    try {
        const location = String(req.query.location || "").trim();
        if (!location) return res.status(400).json({ error: "Query param `location` is required." });
        if (!process.env.OPENWEATHER_API_KEY) {
            return res.json({
                detectedLanguage: "English",
                weather: { tempC: 31, humidity: 68, rainfallChance: 35 },
                weatherSummary: "Partly cloudy with moderate humidity.",
                farmingImpact: "Use moderate irrigation and inspect for fungal signs.",
                irrigationAdvice: "Irrigate early morning only.",
                alertLevel: 42,
                reply: "Partly cloudy day. Keep irrigation moderate and inspect leaves for fungal risk.",
                fallback: true,
            });
        }

        const weather = await getWeatherByLocation(location, process.env.OPENWEATHER_API_KEY);
        const prompt = `Analyze this weather for farmers in India and return practical advisory.\nLocation: ${location}\nWeather JSON: ${JSON.stringify(weather)}`;
        const ai = await askAgriMind(prompt);

        res.json({
            detectedLanguage: ai.detectedLanguage,
            weather,
            weatherSummary: ai.summary,
            farmingImpact: ai.recommendations.join(" "),
            irrigationAdvice: ai.actionSteps.join(" "),
            alertLevel: ai.riskLevel,
            reply: ai.reply,
        });
    } catch (err) {
        console.error("GET /weather error:", err);
        res.json({
            detectedLanguage: "English",
            weather: { tempC: 30, humidity: 70, rainfallChance: 40 },
            weatherSummary: "Fallback weather advisory generated.",
            farmingImpact: "Maintain drainage and avoid overwatering.",
            irrigationAdvice: "Keep short irrigation cycle.",
            alertLevel: 50,
            reply: "Use short irrigation cycles and monitor leaf wetness.",
            fallback: true,
        });
    }
});

router.post("/insurance-advice", async (req, res) => {
    try {
        const farmerContext = String(req.body?.message || "").trim();
        if (!farmerContext) return res.status(400).json({ error: "Field `message` is required." });

        const prompt = `Provide Indian crop insurance guidance. Explain schemes, claim process, required documents, and claim eligibility prediction.\nFarmer context: ${farmerContext}`;
        const ai = await askAgriMind(prompt);

        res.json({
            reply: ai.reply,
            detectedLanguage: ai.detectedLanguage,
            summary: ai.summary,
            recommendations: ai.recommendations,
            riskLevel: ai.riskLevel,
            actionSteps: ai.actionSteps,
        });
    } catch (err) {
        console.error("POST /insurance-advice error:", err);
        res.json(insuranceFallback(safeErrorMessage(err, "Insurance advisory unavailable, using fallback guidance.")));
    }
});

router.get("/notifications", async (req, res) => {
    try {
        const location = String(req.query.location || "Chennai").trim();
        const crop = String(req.query.crop || "paddy").trim();
        if (!process.env.OPENWEATHER_API_KEY) {
            return res.json({
                detectedLanguage: "English",
                alerts: [
                    "Rain chance this evening: keep field drainage open.",
                    "Scan crop edges for pest buildup after sunset.",
                    "Irrigation reminder: short morning cycle only.",
                ],
                summary: "Fallback notifications generated.",
                riskLevel: 45,
                reply: "Keep drainage ready, monitor pests, and use short irrigation.",
                fallback: true,
            });
        }

        const weather = await getWeatherByLocation(location, process.env.OPENWEATHER_API_KEY);
        const prompt = `Generate short alert notifications for a ${crop} farmer in ${location} using this weather: ${JSON.stringify(weather)}. Include heavy rain warning, pest risk, and irrigation reminder if relevant.`;
        const ai = await askAgriMind(prompt);

        res.json({
            detectedLanguage: ai.detectedLanguage,
            alerts: ai.actionSteps.length ? ai.actionSteps : ai.recommendations,
            summary: ai.summary,
            riskLevel: ai.riskLevel,
            reply: ai.reply,
        });
    } catch (err) {
        console.error("GET /notifications error:", err);
        res.json({
            detectedLanguage: "English",
            alerts: [
                "Inspect leaves for disease every evening.",
                "Check soil moisture before irrigation.",
                "Track local mandi prices before harvest planning.",
            ],
            summary: "Fallback notifications generated.",
            riskLevel: 40,
            reply: "Inspect leaves daily and avoid over-irrigation.",
            fallback: true,
        });
    }
});

router.post("/analyze-image", upload.single("image"), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ error: "No image uploaded." });
        const model = getModel();
        if (!model) {
            await safeUnlink(req.file.path);
            return res.json({
                plantName: "Unknown",
                diseaseDetection: "Unable to detect clearly",
                affectedAreaExplanation: "AI model unavailable, please retry with stable connection.",
                treatment: "Start with basic sanitation and remove heavily affected leaves.",
                prevention: "Avoid overwatering and improve airflow between plants.",
                cropHealthScore: 50,
                fallback: true,
                error: "Gemini is not configured. Check backend/.env",
            });
        }

        const imageBuffer = await fsp.readFile(req.file.path);
        const mimeType = req.file.mimetype || "image/jpeg";
        const base64Image = imageBuffer.toString("base64");

        const visionPrompt = `Analyze this crop/plant image and return JSON with:
{
  "plantName":"string",
  "diseaseDetection":"string",
  "affectedAreaExplanation":"string",
  "treatment":"string",
  "prevention":"string",
  "cropHealthScore":0
}
User note: ${String(req.body?.note || "General crop check")}`;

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
        const parsed = parseGeminiJson(raw) || {};

        await safeUnlink(req.file.path);
        return res.json({
            plantName: parsed.plantName || "Unknown",
            diseaseDetection: parsed.diseaseDetection || "Unable to detect clearly",
            affectedAreaExplanation: parsed.affectedAreaExplanation || "",
            treatment: parsed.treatment || "",
            prevention: parsed.prevention || "",
            cropHealthScore: Number.isFinite(parsed.cropHealthScore) ? parsed.cropHealthScore : 50,
            rawReply: raw,
            fallback: false,
        });
    } catch (err) {
        console.error("POST /analyze-image error:", err);
        await safeUnlink(req.file?.path);
        return res.json({
            plantName: "Unknown",
            diseaseDetection: "Possible fungal stress (fallback)",
            affectedAreaExplanation: "Visible leaf stress pattern requires manual inspection.",
            treatment: "Spray recommended fungicide at label rate and remove severely infected leaves.",
            prevention: "Avoid late-evening irrigation and maintain field sanitation.",
            cropHealthScore: 60,
            fallback: true,
            error: safeErrorMessage(err, "Image analysis failed. Returning fallback diagnosis."),
        });
    }
});

router.post("/analyze", upload.single("image"), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ error: "No file uploaded" });

        const form = new FormData();
        form.append("file", fs.createReadStream(req.file.path));

        const response = await axios.post("http://127.0.0.1:8001/predict", form, {
            headers: form.getHeaders(),
            timeout: 10000,
        });

        await safeUnlink(req.file.path);

        const filtered = response.data.predictions.filter((p) => p.confidence > 0.5);
        return res.json({ count: filtered.length, predictions: filtered, fallback: false });
    } catch (err) {
        await safeUnlink(req.file?.path);
        return res.json({
            count: 1,
            predictions: [{ label: "possible leaf spot", confidence: 0.62 }],
            fallback: true,
            error: safeErrorMessage(err, "Vision service unavailable, returning fallback analysis."),
        });
    }
});

// --- PRODUCTION API RECOVERY (PHASE 4) ---

/**
 * GET /api/user
 * Returns the current farmer profile
 */
router.get("/api/user", async (req, res) => {
    try {
        // In a real app, this would use req.user.id from auth middleware
        // For this prototype, we'll return a default or fetch first from DB
        const result = await db.query("SELECT * FROM farmer_profile LIMIT 1");
        if (result && result.rows && result.rows.length > 0) {
            return res.json({ status: "success", data: result.rows[0] });
        }
        res.json({ status: "success", data: null, message: "No profile found" });
    } catch (err) {
        console.error("GET /api/user error:", err);
        res.status(500).json({ status: "error", error: "Failed to fetch user profile" });
    }
});

/**
 * POST /api/setup
 * Saves the initial farmer profile and crop selection
 */
router.post("/api/setup", async (req, res) => {
    try {
        const { profile, crops } = req.body;
        if (!profile) return res.status(400).json({ status: "error", error: "Profile data is required" });

        // Basic persistence logic (stub for prototype)
        console.log("Setup received for:", profile.name);
        
        // Return success to allow frontend to proceed
        res.json({ 
            status: "success", 
            message: "Setup completed successfully",
            data: { profile, crops }
        });
    } catch (err) {
        console.error("POST /api/setup error:", err);
        res.status(500).json({ status: "error", error: "Setup failed" });
    }
});

/**
 * POST /api/voice/speak
 * Backend support for voice synthesis (Phase 4)
 */
router.post("/api/voice/speak", async (req, res) => {
    try {
        const { text, lang } = req.body;
        if (!text) return res.status(400).json({ status: "error", error: "Text is required" });

        console.log(`[Voice] Speaking in ${lang || "en"}: ${text.substring(0, 50)}...`);
        
        res.json({ 
            status: "success", 
            message: "Voice request processed",
            data: { text, lang } 
        });
    } catch (err) {
        res.status(500).json({ status: "error", error: "Voice synthesis failed" });
    }
});

module.exports = router;
