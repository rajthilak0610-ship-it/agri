const { getWeatherByLocation } = require("../../services/weatherService");
const { askAgriMind } = require("../../services/geminiService");
const db = require("../../database/db");

/**
 * Daily automation: weather fetch, task generation, optional DB persist.
 */
async function runDailyAutomation(params) {
    const {
        farmId = null,
        location = "Chennai",
        cropName = "Paddy",
        stage = "vegetative",
    } = params;

    let weather = null;
    if (process.env.OPENWEATHER_API_KEY) {
        weather = await getWeatherByLocation(location, process.env.OPENWEATHER_API_KEY);
    }

    const ai = await askAgriMind(
        `You are the Autonomous Farm Decision Engine. Today evaluate crop stage "${stage}" for ${cropName} at ${location}.
Weather: ${JSON.stringify(weather || {})}
Return concise daily farm tasks as action steps. Focus: irrigation, fertilizer adjustment, pest scouting, weather risks.`
    );

    const tasks = (ai.actionSteps && ai.actionSteps.length ? ai.actionSteps : ai.recommendations).map((title, i) => ({
        title: String(title).slice(0, 500),
        details: ai.summary,
        priority: ai.riskLevel > 70 ? "high" : "normal",
        order: i,
    }));

    const today = new Date().toISOString().slice(0, 10);

    if (!db.isMemory && db.pool && farmId) {
        try {
            for (const t of tasks) {
                await db.query(
                    `INSERT INTO daily_tasks (farm_id, task_date, title, details, priority, source)
           VALUES ($1, $2::date, $3, $4, $5, 'automation')`,
                    [farmId, today, t.title, t.details || "", t.priority]
                );
            }
            if (weather) {
                await db.query(
                    `INSERT INTO weather_logs (farm_id, location, payload_json) VALUES ($1, $2, $3::jsonb)`,
                    [farmId, location, JSON.stringify(weather)]
                );
            }
        } catch (e) {
            console.warn("DB log skipped:", e.message);
        }
    } else {
        tasks.forEach((t) =>
            db.memoryAddTask({
                farm_id: farmId,
                task_date: today,
                title: t.title,
                details: t.details,
                priority: t.priority,
                source: "automation",
            })
        );
    }

    return {
        date: today,
        weather,
        summary: ai.summary,
        riskLevel: ai.riskLevel,
        tasks,
        voiceBrief: ai.reply,
        detectedLanguage: ai.detectedLanguage,
    };
}

module.exports = { runDailyAutomation };
