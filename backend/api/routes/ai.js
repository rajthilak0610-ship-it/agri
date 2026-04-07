const express = require("express");
const fs = require("fs");
const { upload } = require("../middleware/upload");
const { callGemini } = require("../../services/gemini");

const router = express.Router();

const SESSION_TTL_MS = 2 * 60 * 60 * 1000;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX = 10;

const sessions = new Map(); // sessionId -> { soilData, crops, chatHistory, language, carbonScore, rate, updatedAt }

function nowIso() {
  return new Date().toISOString();
}

function cleanupSessions() {
  const now = Date.now();
  for (const [key, value] of sessions.entries()) {
    if (now - (value.updatedAt || 0) > SESSION_TTL_MS) {
      sessions.delete(key);
    }
  }
}

setInterval(cleanupSessions, 15 * 60 * 1000).unref?.();

function getSession(sessionId, lang = "en") {
  const safeId = String(sessionId || "").trim() || `session-${Date.now()}`;
  const current = sessions.get(safeId) || {
    soilData: null,
    crops: null,
    chatHistory: [],
    language: lang,
    carbonScore: null,
    rate: [],
    updatedAt: Date.now(),
  };
  current.language = lang || current.language || "en";
  current.updatedAt = Date.now();
  sessions.set(safeId, current);
  return { safeId, session: current };
}

function hitRateLimit(session) {
  const now = Date.now();
  session.rate = (session.rate || []).filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  session.rate.push(now);
  return session.rate.length > RATE_LIMIT_MAX;
}

function normalize(ok, data, fallback = false, error = null) {
  if (ok) {
    return { success: true, data, fallback };
  }
  return { success: false, data: null, error: error || "AI handler failed", fallback };
}

function withLanguage(text, lang) {
  return `${text}\nRespond in ${lang}. Use simple language suitable for farmers.`;
}

function isObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function validateSoilData(data) {
  return (
    isObject(data) &&
    Number.isFinite(Number(data.health_score)) &&
    Array.isArray(data.deficiencies) &&
    Array.isArray(data.recommendations) &&
    Array.isArray(data.suitable_crops) &&
    typeof data.amendment_plan === "string"
  );
}

function validateCropData(data) {
  return isObject(data) && Array.isArray(data.crops) && data.crops.length > 0;
}

function validateTimelineData(data) {
  return isObject(data) && Array.isArray(data.schedule) && data.schedule.length > 0;
}

function validateDiseaseData(data) {
  return (
    isObject(data) &&
    typeof data.disease_name === "string" &&
    Number.isFinite(Number(data.confidence)) &&
    Array.isArray(data.treatment_steps) &&
    typeof data.organic_remedy === "string"
  );
}

function validateChatData(data) {
  return isObject(data) && typeof data.reply === "string" && data.reply.trim().length > 0;
}

function validateCarbonData(data) {
  return (
    isObject(data) &&
    Number.isFinite(Number(data.score)) &&
    Array.isArray(data.tips) &&
    Number.isFinite(Number(data.carbon_offset_trees)) &&
    typeof data.sdg_badge === "string"
  );
}

function validatePredictionData(data) {
  return (
    isObject(data) &&
    typeof data.location === "string" &&
    (typeof data.temperature === "string" || Number.isFinite(Number(data.temperature))) &&
    (typeof data.humidity === "string" || Number.isFinite(Number(data.humidity))) &&
    (typeof data.wind_speed === "string" || Number.isFinite(Number(data.wind_speed))) &&
    typeof data.predicted_disease === "string" &&
    typeof data.risk_level === "string" &&
    typeof data.tips === "string"
  );
}

function fallbackByModule(moduleName, payload = {}) {
  if (moduleName === "soil") {
    return {
      health_score: 78,
      deficiencies: ["Nitrogen slightly low"],
      recommendations: ["Apply compost 2 tons/acre", "Use split urea application"],
      suitable_crops: ["Paddy", "Banana", "Green gram", "Tapioca"],
      amendment_plan: "Add organic manure and test soil again after 21 days.",
    };
  }

  if (moduleName === "crop") {
    return {
      crops: [
        { name: "Paddy", confidence: 90, planting_window: "June-July", expected_yield: "24-28 q/acre", market_price_trend: "Stable" },
        { name: "Banana", confidence: 84, planting_window: "Year-round", expected_yield: "30-35 t/acre", market_price_trend: "Rising" },
        { name: "Coconut", confidence: 81, planting_window: "Monsoon", expected_yield: "80-110 nuts/palm/year", market_price_trend: "Stable" },
        { name: "Turmeric", confidence: 77, planting_window: "May-June", expected_yield: "70-90 q/acre", market_price_trend: "Moderate" },
        { name: "Vegetable Cowpea", confidence: 73, planting_window: "Aug-Sep", expected_yield: "45-55 q/acre", market_price_trend: "Volatile" },
      ],
    };
  }

  if (moduleName === "timeline") {
    return {
      schedule: [
        { week: 1, activity: "Land preparation and seed selection", inputs_needed: ["Certified seeds", "Organic manure"], weather_watch: "Avoid heavy rain day for sowing", alert: "Check drainage" },
        { week: 2, activity: "Sowing and spacing", inputs_needed: ["Seed drill", "Starter fertilizer"], weather_watch: "Moderate rainfall preferred", alert: "Re-sow gaps" },
        { week: 3, activity: "Irrigation and weed control", inputs_needed: ["Irrigation pump", "Mulch"], weather_watch: "Monitor humidity", alert: "Pest scouting" },
        { week: 4, activity: "Nutrient top-up and disease watch", inputs_needed: ["Foliar spray", "Bio-fungicide"], weather_watch: "High humidity risk", alert: "Leaf spot watch" },
      ],
    };
  }

  if (moduleName === "disease") {
    return {
      disease_name: "Early leaf spot",
      confidence: 72,
      affected_part: "Leaf",
      treatment_steps: ["Remove infected leaves", "Apply recommended fungicide", "Repeat after 5-7 days"],
      organic_remedy: "Neem oil spray 3ml/L",
      urgency_level: "medium",
    };
  }

  if (moduleName === "carbon") {
    const area = Number(payload.areaAcres || payload.area || 3);
    return {
      score: 82,
      breakdown: { deductions: 18, bonus: 0, base: 100 },
      tips: ["Switch 30% fertilizer to organic", "Adopt drip irrigation on high-use plot"],
      carbon_offset_trees: Math.max(12, Math.round(area * 5)),
      sdg_badge: "SDG 13 Climate Action",
    };
  }

  if (moduleName === "chat") {
    return {
      reply: "I can help with crops, soil, weather, and disease. Share your crop and district for precise advice.",
    };
  }

  if (moduleName === "prediction") {
    return {
      location: payload.location || "Kottayam, Kerala",
      temperature: `${payload.temperature ?? 28}°C`,
      humidity: `${payload.humidity ?? 87}%`,
      wind_speed: `${payload.windSpeed ?? 6} km/h`,
      predicted_disease: "Leaf Spot Disease",
      risk_level: "High",
      tips: "Spray bio-fungicide in evening and avoid leaf wetness overnight.",
    };
  }

  return { message: "Fallback response generated." };
}

async function handleSoilAnalysis(payload, lang) {
  const systemPrompt = withLanguage(
    "You are an expert soil scientist for Kerala agriculture. Return valid JSON only.",
    lang,
  );
  const userPrompt = `Given: pH=${payload.ph}, N=${payload.n}, P=${payload.p}, K=${payload.k}, moisture=${payload.moisture}, location=${payload.district}. Return JSON: { health_score, deficiencies[], recommendations[], suitable_crops[], amendment_plan }`;

  const response = await callGemini(systemPrompt, userPrompt, true);
  if (!response.success || !validateSoilData(response.data)) return normalize(true, fallbackByModule("soil"), true);
  return normalize(true, response.data, false);
}

async function handleCropRecommendation(payload, lang) {
  const systemPrompt = withLanguage(
    "You are an agronomy planner for Kerala. Return valid JSON only.",
    lang,
  );
  const userPrompt = `Input soil=${JSON.stringify(payload.soil || {})}, season=${payload.season}, district=${payload.district}, water=${payload.waterAvailability}. Return JSON: { crops:[{name, confidence, planting_window, expected_yield, market_price_trend}] } with top 5 crops.`;

  const response = await callGemini(systemPrompt, userPrompt, true);
  if (!response.success || !validateCropData(response.data)) return normalize(true, fallbackByModule("crop"), true);
  return normalize(true, response.data, false);
}

async function handleCropTimeline(payload, lang) {
  const systemPrompt = withLanguage(
    "You are a crop operations planner. Return valid JSON only.",
    lang,
  );
  const userPrompt = `Input crop=${payload.crop}, planting_date=${payload.plantingDate}, district=${payload.district}. Return JSON: { schedule:[{ week, activity, inputs_needed, weather_watch, alert }] }`;

  const response = await callGemini(systemPrompt, userPrompt, true);
  if (!response.success || !validateTimelineData(response.data)) return normalize(true, fallbackByModule("timeline"), true);
  return normalize(true, response.data, false);
}

async function handleDiseaseDetection(payload, lang) {
  const systemPrompt = withLanguage(
    "You are a plant pathologist. Return valid JSON only.",
    lang,
  );
  const userPrompt = "Identify plant disease. Return JSON: { disease_name, confidence, affected_part, treatment_steps[], organic_remedy, urgency_level }";

  const response = await callGemini(systemPrompt, userPrompt, true, {
    model: "vision",
    imagePart: payload.imagePart,
  });

  if (!response.success || !validateDiseaseData(response.data)) return normalize(true, fallbackByModule("disease"), true);
  return normalize(true, response.data, false);
}

function computeCarbonScore(payload = {}) {
  const base = 100;
  const fertilizerQty = Number(payload.fertilizerQty || 0);
  const pesticideQty = Number(payload.pesticideQty || 0);
  const irrigation = String(payload.irrigationMethod || "").toLowerCase();
  const residue = String(payload.cropResidueHandling || "").toLowerCase();
  const fertilizerType = String(payload.fertilizerType || "").toLowerCase();
  const areaAcres = Number(payload.areaAcres || payload.farmingArea || 1);

  let deduction = 0;
  let bonus = 0;

  if (fertilizerType.includes("chemical")) deduction += 12;
  deduction += Math.min(20, fertilizerQty * 0.5);
  deduction += Math.min(18, pesticideQty * 0.8);

  if (irrigation.includes("drip")) bonus += 10;
  if (fertilizerType.includes("organic")) bonus += 8;
  if (residue.includes("compost")) bonus += 10;
  if (residue.includes("burn")) deduction += 10;

  const score = Math.max(0, Math.min(100, Math.round(base - deduction + bonus)));
  const trees = Math.max(4, Math.round((score / 10) * areaAcres));

  return { score, breakdown: { base, deduction, bonus }, trees };
}

async function handleCarbonKarma(payload, lang) {
  const computed = computeCarbonScore(payload);

  const systemPrompt = withLanguage(
    "You are a sustainability advisor for farmers. Return valid JSON only.",
    lang,
  );
  const userPrompt = `Given score=${computed.score} and inputs=${JSON.stringify(payload)}. Return JSON: { tips[], carbon_offset_trees, sdg_badge }`;

  const response = await callGemini(systemPrompt, userPrompt, true);

  if (!response.success || !isObject(response.data)) {
    const fallback = fallbackByModule("carbon", payload);
    return normalize(
      true,
      {
        score: computed.score,
        breakdown: computed.breakdown,
        tips: fallback.tips,
        carbon_offset_trees: fallback.carbon_offset_trees,
        sdg_badge: fallback.sdg_badge,
      },
      true,
    );
  }

  const normalized = {
    score: computed.score,
    breakdown: computed.breakdown,
    tips: asArray(response.data.tips).length ? response.data.tips : ["Continue composting and reduce chemical use."],
    carbon_offset_trees: Number.isFinite(Number(response.data.carbon_offset_trees)) ? Number(response.data.carbon_offset_trees) : computed.trees,
    sdg_badge: response.data.sdg_badge || "SDG 13 Climate Action",
  };

  if (!validateCarbonData(normalized)) {
    const fallback = fallbackByModule("carbon", payload);
    return normalize(
      true,
      {
        score: computed.score,
        breakdown: computed.breakdown,
        tips: fallback.tips,
        carbon_offset_trees: fallback.carbon_offset_trees,
        sdg_badge: fallback.sdg_badge,
      },
      true,
    );
  }

  return normalize(true, normalized, false);
}

async function handleChatbot(payload, lang, session) {
  const systemPrompt = withLanguage(
    "You are AgriSakha, a farming assistant for Kerala farmers. Answer only agriculture-related questions.",
    lang,
  );

  const history = Array.isArray(session.chatHistory) ? session.chatHistory.slice(-8) : [];
  const userPrompt = `Conversation history: ${JSON.stringify(history)}\nUser question: ${payload.message || payload.query || ""}. Return JSON: { reply }`;

  const response = await callGemini(systemPrompt, userPrompt, true);
  if (!response.success || !validateChatData(response.data)) return normalize(true, fallbackByModule("chat"), true);
  return normalize(true, response.data, false);
}

async function handlePrediction(payload, lang) {
  const systemPrompt = withLanguage(
    `You are an AI-powered farming assistant.

The system has TWO MODES:

MODE 1: PREDICTION (DEFAULT)
INPUT:
- User location (auto-detected)
- Weather data: Temperature, Humidity, Wind speed

PROCESS:
- Analyze environmental conditions
- Predict pest/disease risk (NOT detection)
- Select most likely issue from predefined crop models

OUTPUT FORMAT:
{
  "location": "",
  "temperature": "",
  "humidity": "",
  "wind_speed": "",
  "predicted_disease": "",
  "risk_level": "Low / Medium / High",
  "tips": ""
}

MODE 2: IMAGE ANALYSIS (OPTIONAL)
INPUT:
- Uploaded crop image

PROCESS:
- Match image with predefined diseases (demo mode)
- Return closest known disease (no real ML needed)

RULES:
- Do NOT ask user for manual environmental input
- Always give short, actionable farmer tips
- Keep output simple and clear
- Return valid JSON only.`,
    lang,
  );

  const userPrompt = `Prediction mode input:
location=${payload.location || "Kottayam, Kerala"}
temperature=${payload.temperature ?? 28}
humidity=${payload.humidity ?? 87}
wind_speed=${payload.windSpeed ?? 6}
field=${payload.field || "Banana Farm"}
Return JSON only in the required format.`;

  const response = await callGemini(systemPrompt, userPrompt, true);
  if (!response.success || !validatePredictionData(response.data)) {
    return normalize(true, fallbackByModule("prediction", payload), true);
  }
  return normalize(true, response.data, false);
}

router.post("/ai", async (req, res) => {
  try {
    const { module, payload = {}, sessionId, lang = "en" } = req.body || {};
    if (!module) {
      return res.status(400).json(normalize(false, null, false, "module is required"));
    }

    const { safeId, session } = getSession(sessionId, lang);
    if (hitRateLimit(session)) {
      return res.status(429).json(normalize(false, null, true, "Rate limit exceeded: max 10 req/min per session"));
    }

    let result;

    if (module === "soil") {
      result = await handleSoilAnalysis(payload, lang);
      session.soilData = result.data;
    } else if (module === "crop") {
      result = await handleCropRecommendation(payload, lang);
      session.crops = result.data;
    } else if (module === "timeline") {
      result = await handleCropTimeline(payload, lang);
    } else if (module === "chat") {
      result = await handleChatbot(payload, lang, session);
      session.chatHistory = [...(session.chatHistory || []), { role: "user", text: payload.message || "" }, { role: "assistant", text: result.data?.reply || "" }].slice(-20);
    } else if (module === "prediction") {
      result = await handlePrediction(payload, lang);
    } else if (module === "carbon") {
      result = await handleCarbonKarma(payload, lang);
      session.carbonScore = result.data;
    } else {
      return res.status(400).json(normalize(false, null, false, `Unsupported module: ${module}`));
    }

    sessions.set(safeId, { ...session, updatedAt: Date.now() });
    return res.json(result);
  } catch (error) {
    return res.status(500).json(normalize(false, null, true, error.message || "AI route failure"));
  }
});

router.post("/ai/disease", upload.single("image"), async (req, res) => {
  try {
    const sessionId = req.body?.sessionId;
    const lang = req.body?.lang || "en";
    const { safeId, session } = getSession(sessionId, lang);

    if (hitRateLimit(session)) {
      return res.status(429).json(normalize(false, null, true, "Rate limit exceeded: max 10 req/min per session"));
    }

    if (!req.file) {
      return res.status(400).json(normalize(false, null, false, "image file is required"));
    }

    const imageBuffer = fs.readFileSync(req.file.path);
    const imagePart = {
      inlineData: {
        mimeType: req.file.mimetype || "image/jpeg",
        data: imageBuffer.toString("base64"),
      },
    };

    const result = await handleDiseaseDetection({ imagePart }, lang);
    session.lastDisease = result.data;
    sessions.set(safeId, { ...session, updatedAt: Date.now() });

    return res.json(result);
  } catch (error) {
    return res.status(500).json(normalize(false, null, true, error.message || "Disease detection failed"));
  } finally {
    if (req.file?.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
  }
});

router.get("/ai/session/:sessionId", (req, res) => {
  cleanupSessions();
  const session = sessions.get(req.params.sessionId);
  if (!session) {
    return res.json({ success: true, data: null });
  }
  return res.json({ success: true, data: session, timestamp: nowIso() });
});

module.exports = {
  aiRouter: router,
  sessions,
};
