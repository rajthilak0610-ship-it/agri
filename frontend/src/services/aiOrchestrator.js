import { cksService } from "./cksService";
import { callDiseaseAI, callUnifiedAI, fetchWeather, getSessionId } from "./unifiedAiService";
import { translateText } from "./translationService.js";
import { toSupportedLanguage } from "../i18n/translations.js";

function normalizeText(text) {
  return String(text || "").trim();
}

function withFallback(run, fallbackValue) {
  return run().catch(() => (typeof fallbackValue === "function" ? fallbackValue() : fallbackValue));
}

function fallbackChat(message) {
  const input = String(message || "").toLowerCase();
  if (input.includes("disease") || input.includes("leaf")) {
    return "Scan leaf images and remove infected leaves quickly. I can suggest treatment steps for your crop.";
  }
  if (input.includes("water") || input.includes("irrigation")) {
    return "Use early-morning irrigation and avoid waterlogging during humid periods.";
  }
  return "Share crop and district so I can give localized farming advice.";
}

function emitChunks(onChunk, text) {
  if (!onChunk) return;
  onChunk(text);
}

function uiLangFromContext(ctx = {}) {
  return toSupportedLanguage(ctx?.language || localStorage.getItem("app_lang") || localStorage.getItem("lang") || "en");
}

export const aiOrchestrator = {
  async initSession(context = {}) {
    return {
      id: getSessionId(),
      status: "active",
      startedAt: new Date().toISOString(),
      contextSnapshot: {
        location: context?.location || "Unknown",
        crop: context?.crop || context?.activeCrop || "Not selected",
      },
    };
  },

  async bootstrapFarmOS(context = {}) {
    const [weather, cks] = await Promise.all([
      fetchWeather(context?.location?.location_name || context?.location || "Kerala"),
      withFallback(() => cksService.getScore(), { data: { score: 58, yearlyRevenue: 92000, carbonSaved: 9 } }),
    ]);
    return { weather, cks: cks?.data || cks };
  },

  async preloadDashboardIntelligence(context = {}) {
    const [weather, cksScore] = await Promise.all([
      fetchWeather(context?.location?.location_name || context?.location || "Kerala"),
      withFallback(() => cksService.getScore(), { data: { score: 58, yearlyRevenue: 92000 } }),
    ]);
    return {
      weather,
      cksScore: cksScore?.data || cksScore,
      updatedAt: new Date().toISOString(),
    };
  },

  async chat(message, history = [], farmerCtx = {}, onChunk) {
    const fallback = fallbackChat(message);
    const uiLang = uiLangFromContext(farmerCtx);
    return withFallback(
      async () => {
        const resp = await callUnifiedAI(
          "chat",
          { message: normalizeText(message), history },
          "en",
        );
        const englishReply = resp?.data?.reply || fallback;
        const translatedReply = await translateText(englishReply, uiLang, "en");
        emitChunks(onChunk, translatedReply);
        return translatedReply;
      },
      () => {
        return translateText(fallback, uiLang, "en").then((translated) => {
          emitChunks(onChunk, translated);
          return translated;
        });
      },
    );
  },

  async voiceChat(transcript, farmerCtx = {}) {
    const reply = await this.chat(transcript, [], farmerCtx);
    return { reply, speakAloud: true, fallback: false };
  },

  async imageAnalysis(payload) {
    const uiLang = uiLangFromContext({ language: payload?.lang });
    if (payload?.file instanceof File) {
      return withFallback(
        async () => {
          const out = await callDiseaseAI(payload.file, "en");
          const data = out?.data || out;
          if (data?.observations || data?.warnings || data?.recommendations) {
            return {
              ...data,
              observations: await translateText(data.observations || "", uiLang, "en"),
              warnings: await translateText(data.warnings || "", uiLang, "en"),
              recommendations: await translateText(data.recommendations || "", uiLang, "en"),
            };
          }
          return data;
        },
        async () => ({
          observations: await translateText("Could not analyze image", uiLang, "en"),
          warnings: await translateText("Retry with a clearer photo", uiLang, "en"),
          recommendations: await translateText("Re-upload image", uiLang, "en"),
        }),
      );
    }

    return this.predictDisease(payload?.image, payload?.cropName || "crop", {
      language: payload?.lang,
    });
  },

  async recommendCrops(ctx, onChunk, payload = {}) {
    const uiLang = uiLangFromContext(ctx);
    return withFallback(
      async () => {
        const resp = await callUnifiedAI(
          "crop",
          {
            soil: payload.soil || payload.soilData || {},
            season: payload.season || ctx?.season || "Kharif",
            district: payload.district || ctx?.district || "Kerala",
            waterAvailability: payload.waterAvailability || "medium",
          },
          "en",
        );
        const crops = resp?.data?.crops || [];
        const englishSummary = crops.length
          ? crops.map((c, i) => `${i + 1}. ${c.name} (${c.confidence}%)`).join("\n")
          : "No crops returned";
        const translatedSummary = await translateText(englishSummary, uiLang, "en");
        emitChunks(onChunk, translatedSummary);
        return translatedSummary;
      },
      async () => {
        const fallback = "1. Paddy (90%)\n2. Banana (84%)\n3. Coconut (81%)\n4. Turmeric (77%)\n5. Cowpea (73%)";
        const translated = await translateText(fallback, uiLang, "en");
        emitChunks(onChunk, translated);
        return translated;
      },
    );
  },

  async generateTimeline(ctx, crop, onChunk, payload = {}) {
    const uiLang = uiLangFromContext(ctx);
    return withFallback(
      async () => {
        const resp = await callUnifiedAI(
          "timeline",
          {
            crop: crop || payload.crop || ctx?.crops?.[0] || "Paddy",
            plantingDate: payload.plantingDate || new Date().toISOString().split("T")[0],
            district: payload.district || ctx?.district || "Kerala",
          },
          "en",
        );
        const schedule = resp?.data?.schedule || [];
        const englishSummary = schedule.length
          ? schedule.map((w) => `Week ${w.week}: ${w.activity}`).join("\n")
          : "Timeline unavailable";
        const translatedSummary = await translateText(englishSummary, uiLang, "en");
        emitChunks(onChunk, translatedSummary);
        return translatedSummary;
      },
      async () => {
        const fallback = "Week 1: Land preparation\nWeek 2: Sowing\nWeek 3: Irrigation and scouting\nWeek 4: Nutrient and disease watch";
        const translated = await translateText(fallback, uiLang, "en");
        emitChunks(onChunk, translated);
        return translated;
      },
    );
  },

  async predictDisease(fileOrBase64, cropName, ctx = {}) {
    const uiLang = uiLangFromContext(ctx);
    if (fileOrBase64 instanceof File) {
      const resp = await callDiseaseAI(fileOrBase64, "en");
      const data = resp?.data || resp;
      if (!data || typeof data !== "object") return data;
      return {
        ...data,
        disease_name: data.disease_name ? await translateText(data.disease_name, uiLang, "en") : data.disease_name,
        affected_part: data.affected_part ? await translateText(data.affected_part, uiLang, "en") : data.affected_part,
        organic_remedy: data.organic_remedy ? await translateText(data.organic_remedy, uiLang, "en") : data.organic_remedy,
        treatment_steps: Array.isArray(data.treatment_steps)
          ? await Promise.all(data.treatment_steps.map((step) => translateText(step, uiLang, "en")))
          : data.treatment_steps,
      };
    }

    return withFallback(
      async () => {
        const resp = await callUnifiedAI("chat", {
          message: `Disease check requested for ${cropName}.`,
        }, "en");
        const translatedDisease = await translateText(resp?.data?.reply || "Potential disease", uiLang, "en");
        return {
          healthStatus: "Unhealthy",
          disease: translatedDisease,
          severity: "Medium",
          cause: await translateText("Leaf pattern indicates probable fungal stress", uiLang, "en"),
          immediateAction: await translateText("Remove infected leaves and spray advised fungicide", uiLang, "en"),
          treatment: await translateText("Repeat spray after 5-7 days", uiLang, "en"),
          fertilizerPlan: await translateText("Balanced NPK and potash support", uiLang, "en"),
          prevention: await translateText("Morning irrigation and weekly scouting", uiLang, "en"),
          daysToAct: "1-2",
          fallback: true,
        };
      },
      {
        healthStatus: "Unhealthy",
        disease: "Potential stress detected",
        severity: "Medium",
        cause: "Likely moisture or nutrient imbalance",
        immediateAction: "Inspect affected leaves today",
        treatment: "Apply recommended fungicide/organic spray",
        fertilizerPlan: "Use balanced NPK split dose",
        prevention: "Maintain spacing and weekly scouting",
        daysToAct: "1-2",
        fallback: true,
      },
    );
  },

  async analyzeSoil(ctx, onChunk, payload = {}) {
    const uiLang = uiLangFromContext(ctx);
    return withFallback(
      async () => {
        const resp = await callUnifiedAI(
          "soil",
          {
            ph: payload.ph,
            n: payload.n,
            p: payload.p,
            k: payload.k,
            moisture: payload.moisture,
            district: payload.district || ctx?.district || "Kerala",
          },
          "en",
        );
        const data = resp?.data || {};
        const englishSummary = `Health ${data.health_score || "NA"}. Crops: ${(data.suitable_crops || []).join(", ")}.`;
        const translatedSummary = await translateText(englishSummary, uiLang, "en");
        emitChunks(onChunk, translatedSummary);
        return translatedSummary;
      },
      async () => {
        const fallback = "Health 78. Crops: Paddy, Banana, Green gram, Tapioca.";
        const translated = await translateText(fallback, uiLang, "en");
        emitChunks(onChunk, translated);
        return translated;
      },
    );
  },

  async carbonKarma(ctx, payload = {}) {
    const uiLang = uiLangFromContext(ctx);
    const resp = await callUnifiedAI("carbon", payload, "en");
    const data = resp?.data || resp;
    if (!data || typeof data !== "object") return data;
    const tips = Array.isArray(data.tips) ? await Promise.all(data.tips.map((tip) => translateText(tip, uiLang, "en"))) : data.tips;
    const sdgBadge = data.sdg_badge ? await translateText(data.sdg_badge, uiLang, "en") : data.sdg_badge;
    return { ...data, tips, sdg_badge: sdgBadge };
  },
};
