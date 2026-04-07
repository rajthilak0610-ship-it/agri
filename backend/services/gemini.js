const crypto = require("crypto");
const { GoogleGenerativeAI } = require("@google/generative-ai");

const DEMO_MODE = String(process.env.DEMO_MODE || "").toLowerCase() === "true";
const DEV_LOG_AI =
  String(process.env.DEV_LOG_AI || "").toLowerCase() === "true" ||
  process.env.NODE_ENV !== "production";

const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_PENDING = 5;
const PENDING_CHECK_MS = 50;

const cache = new Map();
let pendingRequests = 0;

const genAI = process.env.GEMINI_API_KEY ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY) : null;
const flashModel = genAI ? genAI.getGenerativeModel({ model: "gemini-1.5-flash" }) : null;
const visionModel = genAI ? genAI.getGenerativeModel({ model: "gemini-1.5-pro" }) : null;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForQueueSlot() {
  const startedAt = Date.now();
  while (pendingRequests >= MAX_PENDING) {
    await sleep(PENDING_CHECK_MS);
    if (Date.now() - startedAt > 15_000) break;
  }
}

function normalizeRawText(raw) {
  return String(raw || "")
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2018\u2019]/g, "'")
    .trim();
}

function extractJsonCandidate(text) {
  const raw = normalizeRawText(text);
  if (!raw) return "";

  if ((raw.startsWith("{") && raw.endsWith("}")) || (raw.startsWith("[") && raw.endsWith("]"))) {
    return raw;
  }

  let start = -1;
  let depth = 0;
  let opening = "";
  let closing = "";

  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (start === -1 && (ch === "{" || ch === "[")) {
      start = i;
      opening = ch;
      closing = ch === "{" ? "}" : "]";
      depth = 1;
      continue;
    }

    if (start !== -1) {
      if (ch === opening) depth += 1;
      if (ch === closing) depth -= 1;
      if (depth === 0) {
        return raw.slice(start, i + 1).trim();
      }
    }
  }

  return raw;
}

function safeJsonParse(raw) {
  const candidate = extractJsonCandidate(raw);
  try {
    return JSON.parse(candidate);
  } catch {
    return null;
  }
}

function hashKey(input) {
  return crypto.createHash("sha256").update(input).digest("hex");
}

function getCached(cacheKey) {
  const item = cache.get(cacheKey);
  if (!item) return null;
  if (Date.now() - item.timestamp > CACHE_TTL_MS) {
    cache.delete(cacheKey);
    return null;
  }
  return item.value;
}

function setCached(cacheKey, value) {
  cache.set(cacheKey, { value, timestamp: Date.now() });
}

function logDev(label, payload) {
  if (!DEV_LOG_AI) return;
  console.log(`[AI:${label}]`, payload);
}

async function repairJsonWithGemini(rawText) {
  if (!flashModel) return null;
  try {
    const repairPrompt = `Convert the following output into strict valid JSON only. Do not add explanation.\\n\\n${rawText}`;
    const fixed = await flashModel.generateContent(repairPrompt);
    const repairedText = fixed?.response?.text?.() || "";
    return safeJsonParse(repairedText);
  } catch {
    return null;
  }
}

async function callGemini(systemPrompt, userPrompt, jsonMode = false, options = {}) {
  const model = options.model === "vision" ? visionModel : flashModel;
  const imagePart = options.imagePart || null;

  const payloadKey = hashKey(
    JSON.stringify({ systemPrompt, userPrompt, jsonMode, model: options.model || "flash", hasImage: Boolean(imagePart) }),
  );

  const cached = getCached(payloadKey);
  if (cached) {
    return { success: true, data: cached, fallback: false, cached: true };
  }

  if (DEMO_MODE || !model) {
    return { success: false, data: null, fallback: true, error: "Gemini unavailable or DEMO_MODE enabled" };
  }

  await waitForQueueSlot();
  pendingRequests += 1;

  try {
    logDev("prompt", { systemPrompt, userPrompt, jsonMode, model: options.model || "flash" });

    const contents = imagePart
      ? [{ role: "user", parts: [{ text: userPrompt }, imagePart] }]
      : [{ role: "user", parts: [{ text: userPrompt }] }];

    const result = await model.generateContent({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
    });

    const rawText = result?.response?.text?.() || "";
    logDev("response", rawText.slice(0, 2000));

    if (!jsonMode) {
      setCached(payloadKey, rawText);
      return { success: true, data: rawText, fallback: false };
    }

    const parsed = safeJsonParse(rawText);
    if (parsed && typeof parsed === "object") {
      setCached(payloadKey, parsed);
      return { success: true, data: parsed, fallback: false };
    }

    const repaired = await repairJsonWithGemini(rawText);
    if (repaired && typeof repaired === "object") {
      setCached(payloadKey, repaired);
      return { success: true, data: repaired, fallback: false };
    }

    return {
      success: false,
      data: null,
      fallback: true,
      error: "Gemini JSON parse failure after repair attempt",
      rawText,
    };
  } catch (error) {
    return { success: false, data: null, fallback: true, error: error.message || "Gemini call failed" };
  } finally {
    pendingRequests = Math.max(0, pendingRequests - 1);
  }
}

module.exports = {
  callGemini,
  safeJsonParse,
};
