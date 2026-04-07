const express = require("express");
const axios = require("axios");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const generateDemoReply = require("../../utils/demoResponseEngine");

const router = express.Router();

const MODEL_NAME = process.env.GEMINI_MODEL || "gemini-1.5-pro";
const key = process.env.GEMINI_API_KEY || "";
const genAI = key ? new GoogleGenerativeAI(key) : null;
const model = genAI ? genAI.getGenerativeModel({ model: MODEL_NAME }) : null;

const REQUEST_WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 40;
const requestBuckets = new Map();

function getIp(req) {
  return req.headers["x-forwarded-for"]?.split(",")[0]?.trim() || req.ip || "unknown";
}

function tooManyRequests(req) {
  const ip = getIp(req);
  const now = Date.now();
  const bucket = requestBuckets.get(ip) || [];
  const recent = bucket.filter((ts) => now - ts < REQUEST_WINDOW_MS);
  recent.push(now);
  requestBuckets.set(ip, recent);
  return recent.length > MAX_REQUESTS_PER_WINDOW;
}

function normalizeHistory(history = []) {
  if (!Array.isArray(history)) return [];
  return history
    .filter((item) => item && typeof item === "object")
    .map((item) => ({
      role: item.role === "assistant" || item.role === "model" ? "model" : "user",
      parts: [{ text: String(item.text || item.content || "") }],
    }))
    .filter((msg) => msg.parts[0].text.trim().length > 0)
    .slice(-20);
}

function languageName(lang) {
  const map = {
    en: "English",
    ta: "Tamil",
    hi: "Hindi",
    te: "Telugu",
    kn: "Kannada",
    ml: "Malayalam",
    bn: "Bengali",
    mr: "Marathi",
    gu: "Gujarati",
  };
  return map[String(lang || "en").toLowerCase()] || "English";
}

function safeJsonParse(text) {
  try {
    return JSON.parse(String(text || ""));
  } catch (_error) {
    return null;
  }
}

function buildAssistantPrompt(farmerCtx = {}, lang = "en") {
  const safe = {
    name: farmerCtx?.name || "Farmer",
    location: [farmerCtx?.village, farmerCtx?.district, farmerCtx?.state].filter(Boolean).join(", ") || "India",
    crops: Array.isArray(farmerCtx?.crops) && farmerCtx.crops.length ? farmerCtx.crops.join(", ") : "not specified",
    soilType: farmerCtx?.soilType || "unknown",
    irrigation: farmerCtx?.irrigation || "unknown",
    farmSize: farmerCtx?.farmSize || "unknown",
  };
  const langName = languageName(lang);
  return `You are KisanAI, an expert farmer assistant.
Respond only in ${langName} with simple rural vocabulary.
Keep responses practical and actionable.
Farmer context:
- Name: ${safe.name}
- Location: ${safe.location}
- Crops: ${safe.crops}
- Soil: ${safe.soilType}
- Irrigation: ${safe.irrigation}
- Farm size: ${safe.farmSize} acres`;
}

router.post("/chat", async (req, res) => {
  const { message = "", history = [], farmerCtx = {}, lang = "en", stream = true } = req.body || {};
  const userMessage = String(message || "").trim();

  if (!userMessage) {
    return res.status(400).json({ error: true, message: "Message is required" });
  }
  if (tooManyRequests(req)) {
    return res.status(429).json({ error: true, message: "Too many requests. Please wait." });
  }
  if (!model) {
    return res.json({ reply: generateDemoReply(userMessage), fallback: true });
  }

  const prompt = buildAssistantPrompt(farmerCtx, lang);
  const contents = [
    { role: "user", parts: [{ text: prompt }] },
    ...normalizeHistory(history),
    { role: "user", parts: [{ text: userMessage }] },
  ];

  try {
    if (!stream) {
      const result = await model.generateContent({ contents });
      const aiText = String(result?.response?.text?.() || "").trim();
      if (aiText.length < 5) {
        return res.json({ reply: generateDemoReply(userMessage), fallback: true });
      }
      return res.json({ reply: aiText });
    }

    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Transfer-Encoding", "chunked");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();

    const result = await model.generateContentStream({ contents });
    let streamedText = "";
    for await (const chunk of result.stream) {
      const text = chunk?.text?.();
      if (text) streamedText += text;
    }
    const finalReply = streamedText.trim().length >= 5 ? streamedText : generateDemoReply(userMessage);
    res.write(finalReply);
    return res.end();
  } catch (err) {
    console.error("[/api/chat error]", err.message);
    if (!res.headersSent) {
      return res.json({ reply: generateDemoReply(userMessage), fallback: true });
    }
    res.write(generateDemoReply(userMessage));
    return res.end();
  }
});

router.post("/voice", async (req, res) => {
  const { transcript = "", farmerCtx = {}, lang = "en" } = req.body || {};
  const spoken = String(transcript || "").trim();
  if (!spoken) return res.status(400).json({ error: true, message: "Transcript is required" });
  if (tooManyRequests(req)) return res.status(429).json({ error: true, message: "Too many requests. Please wait." });
  if (!model) {
    return res.json({
      reply: generateDemoReply(spoken),
      speakAloud: true,
      fallback: true,
      message: "AI temporarily unavailable",
    });
  }

  const prompt = `${buildAssistantPrompt(farmerCtx, lang)}
VOICE MODE: Keep answer to 2-3 short spoken sentences.
Farmer said: "${spoken}"`;

  try {
    const result = await model.generateContent(prompt);
    const reply = result?.response?.text?.()?.trim() || "AI temporarily unavailable";
    return res.json({ reply, speakAloud: true });
  } catch (err) {
    console.error("[/api/voice error]", err.message);
    return res.json({
      reply: generateDemoReply(spoken),
      speakAloud: true,
      fallback: true,
      message: "AI temporarily unavailable",
    });
  }
});

router.post("/image-analysis", async (req, res) => {
  const { image = "", question = "", farmerCtx = {}, lang = "en" } = req.body || {};
  const data = String(image || "").trim();
  if (!data) return res.status(400).json({ error: true, message: "Image is required" });
  if (tooManyRequests(req)) return res.status(429).json({ error: true, message: "Too many requests. Please wait." });
  if (!model) {
    return res.json({
      observations: "Image service is currently offline.",
      warnings: "Please retry with a clearer photo in stable network.",
      recommendations: "Until then, inspect leaves manually for spots and wilt.",
      fallback: true,
      message: "AI temporarily unavailable",
    });
  }

  const langName = languageName(lang);
  const prompt = `${buildAssistantPrompt(farmerCtx, lang)}
Analyze crop photo and return ONLY JSON:
{
  "observations":"string",
  "warnings":"string",
  "recommendations":"string"
}
Use simple ${langName}. Question: ${question || "Analyze crop health and what to do next."}`;

  try {
    const result = await model.generateContent([
      prompt,
      { inlineData: { mimeType: "image/jpeg", data } },
    ]);
    const text = result?.response?.text?.() || "";
    const cleaned = text.replace(/```json|```/g, "").trim();
    const parsed = safeJsonParse(cleaned);
    if (parsed && typeof parsed === "object") return res.json({ ...parsed, fallback: false });
    return res.json({
      observations: "Image analyzed.",
      warnings: "Monitor the crop daily.",
      recommendations: cleaned || "Please upload a clearer image.",
      fallback: true,
    });
  } catch (err) {
    console.error("[/api/image-analysis error]", err.message);
    return res.json({
      observations: "Image service unavailable.",
      warnings: "Possible stress symptoms; verify manually.",
      recommendations: "Remove heavily infected leaves and keep irrigation controlled.",
      fallback: true,
      message: "AI temporarily unavailable",
    });
  }
});

router.post("/tts", async (req, res) => {
  const { text = "", lang } = req.body || {};
  const message = String(text || "").trim();

  if (!message) {
    return res.status(400).json({ error: true, message: "Text is required" });
  }

  const requestedLang = String(lang || "").toLowerCase().trim();
  const supported = new Set(["en", "ta", "ml", "hi"]);
  const safeLang = supported.has(requestedLang) ? requestedLang : undefined;
  const ttsServiceUrl = process.env.TTS_SERVICE_URL || "http://127.0.0.1:5001/tts";

  try {
    const upstream = await axios.post(
      ttsServiceUrl,
      { text: message, lang: safeLang },
      {
        responseType: "stream",
        timeout: 45000,
        headers: { "Content-Type": "application/json; charset=utf-8" },
        validateStatus: () => true,
      },
    );

    if (upstream.status >= 400 || !upstream.data) {
      return res.json({
        error: true,
        message: "Voice service is offline. Continuing without speech.",
        code: "TTS_UNAVAILABLE",
        fallback: true,
        speakAloud: false,
      });
    }

    res.status(upstream.status);
    res.setHeader("Content-Type", upstream.headers["content-type"] || "audio/wav");
    res.setHeader("Cache-Control", "no-store");
    upstream.data.pipe(res);
    upstream.data.on("error", () => {
      if (!res.headersSent) {
        res.status(502).json({ error: true, message: "Failed to stream TTS audio" });
      } else {
        res.end();
      }
    });
  } catch (err) {
    return res.json({
      error: true,
      message: "Voice service is offline. Continuing without speech.",
      code: "TTS_UNAVAILABLE",
      detail: err?.message || "tts_proxy_error",
      fallback: true,
      speakAloud: false,
    });
  }
});

module.exports = router;

