const { generateStructuredJson } = require("../../services/geminiService");
const { buildPlannerPrompt, plannerSystemPrompt } = require("../prompts");

function task(title, description, priority, reason, icon, expectedDuration, completed = false) {
    return {
        title,
        description,
        priority,
        reason,
        icon,
        expected_duration: expectedDuration,
        completed,
    };
}

function buildDynamicTasks({ weatherSignal, cropSignal, diseaseSignal, yesterdayReview, farmContext }) {
    const tasks = [];
    const cropName = cropSignal.cropName;
    const soil = farmContext.soilReport || {};
    const humidity = weatherSignal.metrics?.avgHumidity || weatherSignal.current?.humidity || 0;
    const rainProbability = weatherSignal.metrics?.rainProbability || 0;
    const maxTemp = weatherSignal.metrics?.maxTempC || weatherSignal.current?.temperatureC || 0;
    const rainLikely = rainProbability >= 60 || (weatherSignal.metrics?.rainfallNext24h || 0) >= 8;

    if (rainLikely) {
        tasks.push(
            task(
                "Hold irrigation today",
                `Rain is likely, so skip regular irrigation for ${cropName} and inspect drainage instead.`,
                "high",
                "Forecasted rain makes extra watering wasteful and may increase root stress.",
                "cloud-rain",
                "20 min"
            )
        );
    } else {
        tasks.push(
            task(
                "Check morning irrigation need",
                `Review topsoil moisture before watering ${cropName}, then irrigate only if the upper layer is drying.`,
                "high",
                "No strong rain signal was detected, so irrigation should depend on current field moisture.",
                "droplets",
                "30 min"
            )
        );
    }

    tasks.push(
        task(
            `${cropSignal.growthStage.replace(/_/g, " ")} stage crop check`,
            `${cropSignal.stageHint} Walk the main plot and confirm the crop condition matches this stage.`,
            "medium",
            `Today's plan must follow the active ${cropSignal.growthStage} stage of ${cropName}.`,
            "sprout",
            "25 min"
        )
    );

    if (humidity >= 82 || diseaseSignal.level !== "low") {
        tasks.push(
            task(
                "Run disease prevention walk",
                "Inspect leaf surfaces, remove heavily affected leaves if present, and prepare preventive protection if symptoms are increasing.",
                diseaseSignal.level === "high" ? "high" : "medium",
                diseaseSignal.advisory,
                "shield-alert",
                "35 min"
            )
        );
    }

    if (maxTemp >= 35) {
        tasks.push(
            task(
                "Reduce heat stress",
                "Avoid midday field disturbance, protect vulnerable rows if possible, and water during cooler windows only.",
                "high",
                "Today's temperature profile suggests heat stress risk for the crop.",
                "sun",
                "25 min"
            )
        );
    }

    if (soil.ph && (soil.ph < 6.0 || soil.ph > 7.5)) {
        tasks.push(
            task(
                "Review soil correction need",
                `Your latest soil report shows pH around ${soil.ph}. Prepare the right amendment before the next major nutrient round.`,
                "medium",
                "Soil pH is outside the most comfortable crop range, so nutrient efficiency may drop.",
                "flask-conical",
                "20 min"
            )
        );
    } else if (soil.npkJson && Object.keys(soil.npkJson).length) {
        tasks.push(
            task(
                "Match nutrients to today's field work",
                "Use the latest soil report to confirm whether nitrogen, phosphorus, and potassium remain balanced before applying inputs.",
                "medium",
                "Recent soil analysis exists, so today's plan should stay aligned with real nutrient status.",
                "beaker",
                "20 min"
            )
        );
    }

    if (yesterdayReview.pendingCount > 0) {
        tasks.push(
            task(
                "Revisit pending work from yesterday",
                `Carry forward: ${yesterdayReview.pendingTitles.slice(0, 2).join(", ")}.`,
                "medium",
                "Yesterday's unfinished work still affects today's field quality and should not be forgotten.",
                "rotate-ccw",
                "20 min"
            )
        );
    }

    return tasks.slice(0, 6);
}

function normalizeTimelinePayload(raw, fallback) {
    const tasks = Array.isArray(raw?.tasks)
        ? raw.tasks
              .filter((item) => item && item.title && item.description)
              .map((item) => ({
                  title: String(item.title),
                  description: String(item.description),
                  priority: ["high", "medium", "low"].includes(String(item.priority).toLowerCase())
                      ? String(item.priority).toLowerCase()
                      : "medium",
                  reason: String(item.reason || "Generated from farm conditions."),
                  icon: String(item.icon || "sparkles"),
                  expected_duration: String(item.expected_duration || "20 min"),
                  completed: Boolean(item.completed),
              }))
        : [];

    if (!tasks.length) return fallback;

    return {
        date: raw.date || fallback.date,
        crop: raw.crop || fallback.crop,
        tasks,
    };
}

async function runPlannerAgent({ date, farmContext, weatherSignal, cropSignal, diseaseSignal, yesterdayReview }) {
    const fallback = {
        date,
        crop: cropSignal.cropName,
        tasks: buildDynamicTasks({ weatherSignal, cropSignal, diseaseSignal, yesterdayReview, farmContext }),
    };

    if (!process.env.GEMINI_API_KEY) {
        return fallback;
    }

    const payload = {
        date,
        farmer: farmContext.farmerName,
        farm: {
            name: farmContext.farmName,
            location: farmContext.location,
            farmType: farmContext.farmType,
            fieldAreaHa: farmContext.fieldAreaHa,
        },
        cropSignal,
        soilReport: farmContext.soilReport,
        weatherSignal,
        diseaseSignal,
        yesterdayReview,
        candidateTasks: fallback.tasks,
    };

    try {
        const ai = await generateStructuredJson(plannerSystemPrompt, buildPlannerPrompt(payload));
        return normalizeTimelinePayload(ai, fallback);
    } catch (error) {
        console.warn("Planner agent fallback:", error.message);
        return fallback;
    }
}

module.exports = {
    runPlannerAgent,
};
