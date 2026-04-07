require("dotenv").config();
const express = require("express");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const generateDemoReply = require("../../utils/demoResponseEngine");

const router = express.Router();
const DEMO_MODE = String(process.env.DEMO_MODE || "").toLowerCase() === "true";

if (!process.env.GEMINI_API_KEY && !DEMO_MODE) {
  console.error("[FarmAI ERROR] GEMINI_API_KEY missing from .env!");
}

const genAI = process.env.GEMINI_API_KEY ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY) : null;
const flashModel = genAI ? genAI.getGenerativeModel({ model: "gemini-1.5-flash" }) : null;
const proModel = genAI ? genAI.getGenerativeModel({ model: "gemini-1.5-pro" }) : null;
const visionModel = proModel;

console.log("[FarmAI] Gemini ready. Key loaded:", !!process.env.GEMINI_API_KEY);

const LANG_NAMES = {
  en: "English",
  ta: "Tamil",
  hi: "Hindi",
  te: "Telugu",
  kn: "Kannada",
  bn: "Bengali",
  mr: "Marathi",
  gu: "Gujarati",
  pa: "Punjabi",
  ml: "Malayalam",
  or: "Odia",
  ur: "Urdu",
};

const CHAT_FALLBACKS = {
  ta: "மன்னிக்கவும், மீண்டும் முயற்சிக்கவும்.",
  hi: "क्षमा करें, दोबारा कोशिश करें।",
  ml: "ക്ഷമിക്കണം, വീണ്ടും ശ്രമിക്കുക.",
  en: "Sorry, please try again.",
};

const VOICE_FALLBACKS = {
  ta: "மன்னிக்கவும்.",
  hi: "क्षमा करें।",
  ml: "ക്ഷമിക്കണം.",
  en: "Please try again.",
};

function buildSystemPrompt(ctx, lang) {
  const langName = LANG_NAMES[lang] || "English";
  return `You are KisanAI, a warm trusted agricultural assistant for Indian farmers.

FARMER CONTEXT:
  Name: ${ctx?.name || "Farmer"}
  Location: ${ctx?.village || ""}, ${ctx?.district || ""}, ${ctx?.state || "India"}
  Farm size: ${ctx?.farmSize || "unknown"} acres
  Soil: ${ctx?.soilType || "unknown"}, Irrigation: ${ctx?.irrigation || "unknown"}
  Crops: ${(ctx?.crops || []).join(", ") || "unknown"}
  Season: ${ctx?.season || "current"}

LANGUAGE RULE — THIS IS CRITICAL:
  Respond ONLY in ${langName}. Every single word must be in ${langName}.
  Use simple vocabulary a rural farmer with low literacy can understand.
  Never mix languages. If you use a technical term, explain it immediately in simple ${langName}.

RESPONSE RULES:
  - Maximum 4 sentences unless farmer asks for more
  - End every reply with a short follow-up offer in ${langName}
  - URGENT issues (pest, flood, drought): start with URGENT: in ${langName}
  - For prices: give approximate mandi range for their district
  - For govt schemes: mention PM-KISAN and relevant state subsidies`;
}

function streamHeaders(res) {
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Transfer-Encoding", "chunked");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders?.();
}

async function streamPrompt(model, prompt, res, fallbackText) {
  streamHeaders(res);
  try {
    if (!model || DEMO_MODE) {
      res.write(fallbackText);
      return res.end();
    }
    const result = await model.generateContentStream(prompt);
    for await (const chunk of result.stream) {
      const text = chunk.text();
      if (text) res.write(text);
    }
    return res.end();
  } catch (err) {
    console.error("[Gemini Stream Error]", err.message);
    res.write(fallbackText);
    return res.end();
  }
}

async function generateJson(model, content, fallback) {
  try {
    if (!model || DEMO_MODE) return fallback;
    const result = await model.generateContent(content);
    const text = result?.response?.text?.() || "";
    const cleaned = String(text).replace(/```json|```/g, "").trim();
    try {
      return JSON.parse(cleaned);
    } catch {
      return { rawText: text, error: false };
    }
  } catch (err) {
    console.error("[Gemini JSON Error]", err.message);
    return fallback;
  }
}

function normalizeDiseaseResponse(out, fallback) {
  const src = out && typeof out === "object" ? out : {};
  const diseaseText = String(src.disease || src.disease_name || src.name || "").trim();
  const isHealthyHint =
    String(src.healthStatus || src.status || src.condition || "")
      .toLowerCase()
      .includes("healthy") ||
    /healthy/i.test(diseaseText);

  const healthStatus = src.healthStatus || (isHealthyHint ? "Healthy" : "Unhealthy");

  return {
    error: false,
    healthStatus,
    disease: diseaseText || (healthStatus === "Healthy" ? "No disease detected" : fallback.disease),
    severity: src.severity || (healthStatus === "Healthy" ? "Low" : fallback.severity),
    cause: src.cause || src.why || fallback.cause,
    immediateAction: src.immediateAction || src.what || fallback.immediateAction,
    treatment: src.treatment || src.how || fallback.treatment,
    fertilizerPlan: src.fertilizerPlan || src.fertilizer || src.nutrients || "Apply balanced NPK as per soil test recommendation.",
    prevention: src.prevention || fallback.prevention,
    daysToAct: src.daysToAct || src.days_to_act || (healthStatus === "Healthy" ? "Routine monitoring in 3-5 days" : "Within 1-2 days"),
    confidence: src.confidence || src.confidenceScore || "Estimated",
    rawText: src.rawText || "",
  };
}

router.post("/chat", async (req, res) => {
  const { message, history = [], farmerCtx = {}, lang = "en", systemPrompt = "" } = req.body || {};
  const userMessage = String(message || "").trim();
  if (!userMessage) return res.status(400).json({ error: "Empty message" });

  console.log(`[Gemini:chat] lang=${lang} msg="${String(message).slice(0, 50)}"`);
  streamHeaders(res);

  try {
    if (!flashModel || DEMO_MODE) {
      res.write(generateDemoReply(userMessage));
      return res.end();
    }

    const geminiHistory = history.slice(-10).map((m) => ({
      role: m.role === "user" ? "user" : "model",
      parts: [{ text: m.text || m.content || "" }],
    }));

    const chat = flashModel.startChat({
      history: geminiHistory,
      systemInstruction: systemPrompt || buildSystemPrompt(farmerCtx, lang),
    });

    const result = await chat.sendMessageStream(userMessage);
    let streamedText = "";
    for await (const chunk of result.stream) {
      const text = chunk.text();
      if (text) streamedText += text;
    }
    const finalReply = streamedText.trim().length >= 5 ? streamedText : generateDemoReply(userMessage);
    res.write(finalReply);
    return res.end();
  } catch (err) {
    console.error("[Gemini:chat error]", err.message);
    res.write(generateDemoReply(userMessage));
    return res.end();
  }
});

async function handleVoiceChat(req, res) {
  const { transcript = "", farmerCtx = {}, lang = "en", systemPrompt = "" } = req.body || {};
  if (!String(transcript).trim()) {
    return res.json({ reply: VOICE_FALLBACKS[lang] || VOICE_FALLBACKS.en, lang });
  }

  console.log(`[Gemini:voice] lang=${lang} "${String(transcript).slice(0, 50)}"`);
  try {
    if (!flashModel || DEMO_MODE) {
      return res.json({ reply: VOICE_FALLBACKS[lang] || VOICE_FALLBACKS.en, lang, fallback: true, speakAloud: true });
    }

    const prompt = `${systemPrompt || buildSystemPrompt(farmerCtx, lang)}

VOICE MODE: Farmer is SPEAKING to you. Your reply will be READ ALOUD by TTS.
Rules: Maximum 2-3 SHORT sentences. No bullet points. No markdown. No lists.
Speak naturally as if talking face to face. Use ${LANG_NAMES[lang] || "English"} only.

Farmer said: "${transcript}"`;

    const result = await flashModel.generateContent(prompt);
    const reply = result?.response?.text?.()?.trim() || (VOICE_FALLBACKS[lang] || VOICE_FALLBACKS.en);
    return res.json({ reply, lang, speakAloud: true });
  } catch (err) {
    console.error("[Gemini:voice error]", err.message);
    return res.json({ reply: VOICE_FALLBACKS[lang] || VOICE_FALLBACKS.en, lang, error: true, speakAloud: true });
  }
}

router.post("/voice-chat", handleVoiceChat);

// Backward compatible alias
router.post("/voice", async (req, res) => {
  const transcript = req.body?.transcript || req.body?.message || "";
  const body = {
    transcript,
    farmerCtx: req.body?.farmerCtx || {},
    lang: req.body?.lang || "en",
    systemPrompt: req.body?.systemPrompt || "",
  };
  return handleVoiceChat({ ...req, body }, res);
});

router.post("/recommend", async (req, res) => {
  const prompt = req.body?.systemPrompt || "";
  const fallback =
    "Recommended crops: Paddy, Maize, Millets, Turmeric, Groundnut. Prioritize local water availability and market timing.";
  return streamPrompt(proModel, prompt, res, fallback);
});

router.post("/timeline", async (req, res) => {
  const prompt = req.body?.systemPrompt || "";
  const fallback =
    "Phase 1 Land Prep: Clear field, test moisture, prepare seed bed. Phase 2 Sowing: use certified seed and spacing. Phase 3 Growth: weekly irrigation and pest checks. Phase 4 Harvest: monitor maturity and dry produce.";
  return streamPrompt(proModel, prompt, res, fallback);
});

router.post("/soil", async (req, res) => {
  const prompt = req.body?.systemPrompt || "";
  const fallback =
    "Soil looks medium fertility with balanced pH estimate. Apply split nitrogen, add organic compost, and keep moisture uniform. Best crops: paddy, maize, pulses.";
  return streamPrompt(proModel, prompt, res, fallback);
});

router.post("/explain", async (req, res) => {
  const prompt = `${req.body?.systemPrompt || ""}\n\nReport:\n${req.body?.text || ""}`;
  const fallback =
    "Your soil report indicates moderate fertility. Improve with compost, split fertilizer doses, and regular moisture checks. Buy urea and bio-compost as per acre needs.";
  return streamPrompt(proModel, prompt, res, fallback);
});

router.post("/disease", async (req, res) => {
  const fallback = {
    error: false,
    healthStatus: "Unhealthy",
    disease: "Possible leaf spot (fallback analysis)",
    severity: "Medium",
    cause: "Likely humidity and leaf wetness",
    immediateAction: "Spray recommended fungicide in evening and remove heavily affected leaves.",
    treatment: "Apply fungicide as label dose per acre and repeat after 7 days.",
    fertilizerPlan: "Use potassium-rich foliar feed 1-2 kg/acre and avoid heavy nitrogen for 5-7 days.",
    prevention: "Avoid overhead irrigation at night and improve spacing for airflow.",
    daysToAct: "Within 1-2 days",
    confidence: "Fallback",
  };
  try {
    const { image, systemPrompt, farmerCtx = {}, cropName = "crop", lang = "en" } = req.body || {};
    const langName = LANG_NAMES[lang] || "English";
    const strictPrompt = `${systemPrompt || buildSystemPrompt(farmerCtx, lang)}

You are analyzing a farm image for ${cropName}.
Return ONLY valid JSON with this exact schema:
{
  "healthStatus": "Healthy or Unhealthy",
  "disease": "string",
  "severity": "Low|Medium|High|Critical",
  "cause": "string",
  "immediateAction": "string",
  "treatment": "string",
  "fertilizerPlan": "string",
  "prevention": "string",
  "daysToAct": "string",
  "confidence": "string"
}
Use simple farmer vocabulary in ${langName}.`;

    const out = await generateJson(
      visionModel,
      [strictPrompt, { inlineData: { mimeType: "image/jpeg", data: image } }],
      { ...fallback, error: true },
    );
    if (out?.error) return res.json({ ...fallback, error: true });
    return res.json(normalizeDiseaseResponse(out, fallback));
  } catch (err) {
    console.error("[Gemini:disease error]", err.message);
    return res.json({ ...fallback, error: true });
  }
});

router.post("/photo", async (req, res) => {
  const fallback = {
    error: false,
    observations: "Plant canopy is moderate and soil surface appears dry.",
    warnings: "Watch for moisture stress in afternoon hours.",
    recommendations: "Irrigate early morning and add mulch in root zone.",
    analysis: "Fallback photo advisory generated.",
  };
  try {
    const { image, question, systemPrompt, farmerCtx = {}, lang = "en" } = req.body || {};
    const langName = LANG_NAMES[lang] || "English";
    const strictPrompt = `${systemPrompt || buildSystemPrompt(farmerCtx, lang)}

Analyze this farm image and return ONLY valid JSON:
{
  "observations": "string",
  "warnings": "string",
  "recommendations": "string"
}
Question: ${question || "Analyze crop health and suggest actions."}
Use simple farmer words in ${langName}.`;

    const out = await generateJson(
      visionModel,
      [strictPrompt, { inlineData: { mimeType: "image/jpeg", data: image } }],
      { ...fallback, error: true },
    );
    if (out?.error) return res.json({ ...fallback, error: true });
    if (!out?.observations && !out?.warnings && !out?.recommendations && out?.rawText) {
      return res.json({
        error: false,
        observations: fallback.observations,
        warnings: fallback.warnings,
        recommendations: fallback.recommendations,
        analysis: out.rawText,
      });
    }
    return res.json({
      error: false,
      observations: out.observations || fallback.observations,
      warnings: out.warnings || fallback.warnings,
      recommendations: out.recommendations || fallback.recommendations,
      analysis: out.rawText || "",
    });
  } catch (_err) {
    return res.json({ ...fallback, error: true });
  }
});

router.get("/health", (_req, res) =>
  res.json({
    status: "ok",
    geminiKeyLoaded: !!process.env.GEMINI_API_KEY,
    keyPrefix: process.env.GEMINI_API_KEY ? `${process.env.GEMINI_API_KEY.slice(0, 8)}...` : null,
    languages: Object.keys(LANG_NAMES),
  }),
);

module.exports = router;
