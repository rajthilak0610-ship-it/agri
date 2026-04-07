import { toSupportedLanguage } from "../i18n/translations.js";

const ENV_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
const BASE_CANDIDATES = [
  "/api/gemini",
  ENV_BASE ? `${ENV_BASE}/api/gemini` : "",
].filter(Boolean);
const REQUEST_TIMEOUT_MS = 12000;
const MAX_RETRIES = 1;
let preferredBase = BASE_CANDIDATES[0] || "";

const safeCtx = (ctx = {}) => ({
  name: ctx.name || "Farmer",
  village: ctx.village || "Unknown",
  district: ctx.district || "Unknown",
  state: ctx.state || "Unknown",
  farmSize: ctx.farmSize || "Unknown",
  soilType: ctx.soilType || "Unknown",
  irrigation: ctx.irrigation || "Unknown",
  crops: Array.isArray(ctx.crops) && ctx.crops.length ? ctx.crops : ["Not provided"],
  season: ctx.season || "Unknown",
  language: toSupportedLanguage(ctx.language || "en"),
  experience: ctx.experience || "Unknown",
});

const FARMER_CONTEXT = (inputCtx) => {
  const ctx = safeCtx(inputCtx);
  return `
FARMER CONTEXT (always apply):
  Name: ${ctx.name}
  Location: ${ctx.village}, ${ctx.district}, ${ctx.state}, India
  Farm size: ${ctx.farmSize} acres
  Soil type: ${ctx.soilType}
  Irrigation: ${ctx.irrigation}
  Active crops: ${ctx.crops.join(", ")}
  Season: ${ctx.season}
  Language: ${ctx.language}
  Experience: ${ctx.experience}

LANGUAGE RULE: Respond ONLY in ${ctx.language}. Simple farmer vocabulary.
`;
};

async function streamCall(endpoint, body, onChunk) {
  let lastErr = null;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    try {
      let res = null;
      const candidates = [preferredBase, ...BASE_CANDIDATES].filter(Boolean).filter((value, index, arr) => arr.indexOf(value) === index);
      for (const base of candidates) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
        try {
          // eslint-disable-next-line no-await-in-loop
          res = await fetch(`${base}/${endpoint}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
            signal: controller.signal,
          });
          if (res.ok && res.body) {
            preferredBase = base;
            clearTimeout(timeoutId);
            break;
          }
        } catch (innerErr) {
          lastErr = innerErr;
        } finally {
          clearTimeout(timeoutId);
        }
      }

      if (!res || !res.ok) throw new Error(res?.statusText || "Streaming request failed");
      if (!res.body) throw new Error("Streaming body unavailable");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let full = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        full += chunk;
        onChunk?.(full);
      }

      return full;
    } catch (err) {
      lastErr = err;
      if (attempt >= MAX_RETRIES) break;
      await new Promise((resolve) => setTimeout(resolve, 300));
    }
  }
  throw lastErr || new Error("Streaming call failed");
}

async function jsonCall(endpoint, body) {
  let lastErr = null;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    try {
      let res = null;
      const candidates = [preferredBase, ...BASE_CANDIDATES].filter(Boolean).filter((value, index, arr) => arr.indexOf(value) === index);
      for (const base of candidates) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
        try {
          // eslint-disable-next-line no-await-in-loop
          res = await fetch(`${base}/${endpoint}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
            signal: controller.signal,
          });
          if (res.ok) {
            preferredBase = base;
            clearTimeout(timeoutId);
            break;
          }
        } catch (innerErr) {
          lastErr = innerErr;
        } finally {
          clearTimeout(timeoutId);
        }
      }
      if (!res || !res.ok) throw new Error(res?.statusText || "Request failed");
      return await res.json();
    } catch (err) {
      lastErr = err;
      if (attempt >= MAX_RETRIES) break;
      await new Promise((resolve) => setTimeout(resolve, 300));
    }
  }
  console.error(`[GeminiService:${endpoint}]`, lastErr?.message || "unknown error");
  return { error: true, fallback: true, message: "AI is temporarily retrying..." };
}

export const geminiService = {
  chat: (message, history = [], ctx, onChunk) =>
    streamCall(
      "chat",
      {
        message,
        history,
        farmerCtx: safeCtx(ctx),
        lang: safeCtx(ctx).language,
        systemPrompt: `${FARMER_CONTEXT(ctx)}
You are KisanAI, a warm farming assistant. Max 4 sentences unless farmer asks more.
End with a short offer to help further.
Urgent issues start with URGENT: in farmer language. Never say "I don't know."`,
      },
      onChunk,
    ),

  recommendCrops: (ctx, onChunk) =>
    streamCall(
      "recommend",
      {
        systemPrompt: `${FARMER_CONTEXT(ctx)}
Recommend top 5 crops. For each: name, yield/acre, income range, water need,
difficulty, grow days, market demand, risk, rotation benefit, govt MSP.
Start immediately. No preamble.`,
      },
      onChunk,
    ),

  generateTimeline: (ctx, crop, onChunk) =>
    streamCall(
      "timeline",
      {
        systemPrompt: `${FARMER_CONTEXT(ctx)}
Generate complete week-by-week farming timeline for ${crop}.
Today: ${new Date().toISOString().split("T")[0]}.
Phases: Land Prep -> Sowing -> Weekly Growth -> Harvest -> Post-Harvest.
Each milestone: date, task, instruction, quantities in kg/acre, priority (urgent/normal/optional).
Stream phases one by one as you generate. Start immediately with Phase 1.`,
      },
      onChunk,
    ),

  predictDisease: (imageBase64, cropName, ctx) =>
    jsonCall("disease", {
      image: imageBase64,
      cropName,
      farmerCtx: safeCtx(ctx),
      lang: safeCtx(ctx).language,
      systemPrompt: `${FARMER_CONTEXT(ctx)}
Farmer photographed their ${cropName} crop.
Analyze whether crop is HEALTHY or UNHEALTHY and return structured result.
Include:
- healthStatus (Healthy/Unhealthy)
- disease (if unhealthy; else "No disease detected")
- severity (Low/Medium/High/Critical)
- cause (WHY this is happening)
- immediateAction (WHAT to do now)
- treatment (HOW to treat, include chemical + organic dosage/acre)
- fertilizerPlan (WHAT fertilizer/nutrient is needed now, dosage/acre)
- prevention (HOW to prevent recurrence)
- daysToAct
If Critical: start with "URGENT ACTION NEEDED:"
If healthy: "Crop looks healthy!"
Return structured JSON only.`,
    }),

  analyzeSoil: (ctx, onChunk) =>
    streamCall(
      "soil",
      {
        systemPrompt: `${FARMER_CONTEXT(ctx)}
Based on location ${safeCtx(ctx).district}, ${safeCtx(ctx).state}:
Provide: soil type, pH, NPK status, water retention, top 5 crops, amendments (bags/acre), warnings.
Start immediately.`,
      },
      onChunk,
    ),

  analyzePhoto: (imageBase64, question, ctx) =>
    jsonCall("photo", {
      image: imageBase64,
      question,
      farmerCtx: safeCtx(ctx),
      lang: safeCtx(ctx).language,
      systemPrompt: `${FARMER_CONTEXT(ctx)}
Farmer uploaded a farm photo. Analyze: plant health, soil condition, pest warning.
Answer in simple farmer language. Return: { observations, warnings, recommendations }`,
    }),

  voiceChat: (transcript, ctx) =>
    jsonCall("voice-chat", {
      transcript,
      farmerCtx: safeCtx(ctx),
      lang: safeCtx(ctx).language,
      systemPrompt: `${FARMER_CONTEXT(ctx)}
Voice response: maximum 2-3 short sentences. Farmer is LISTENING not reading.
Be warm. Be direct. Use only farmer language.`,
    }),

  // Backward compatibility
  voiceQuery: (transcript, ctx) =>
    jsonCall("voice-chat", {
      transcript,
      farmerCtx: safeCtx(ctx),
      lang: safeCtx(ctx).language,
      systemPrompt: `${FARMER_CONTEXT(ctx)}
Voice response: maximum 2-3 short sentences. Farmer is LISTENING not reading.
Be warm. Be direct. Use only farmer language.`,
    }),

  explainSoilReport: (reportText, ctx, onChunk) =>
    streamCall(
      "explain",
      {
        text: reportText,
        systemPrompt: `${FARMER_CONTEXT(ctx)}
Farmer uploaded soil test report. Explain in simple language:
what is good, what is bad, what to do, what to buy, quantities per acre.
Make it actionable. Start immediately.`,
      },
      onChunk,
    ),
};
