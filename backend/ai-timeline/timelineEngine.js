const { runWeatherAgent } = require("./agents/weatherAgent");
const { runCropAgent } = require("./agents/cropAgent");
const { runDiseaseAgent } = require("./agents/diseaseAgent");
const { runPlannerAgent } = require("./agents/plannerAgent");
const { generatePhaseTimeline } = require("./phaseGenerator");
const memoryService = require("./memoryService");

async function generateTimelineForFarmer({ farmerId, date }) {
    const dateString = date || memoryService.isoDate();
    const farmContext = await memoryService.getFarmContext(farmerId);
    const yesterdayReview = await memoryService.getYesterdayTaskReview(farmContext.farmerId, dateString);

    try {
        const weatherSignal = await runWeatherAgent({
            location: farmContext.location,
            apiKey: process.env.OPENWEATHER_API_KEY || process.env.WEATHER_API_KEY,
        });
        const cropSignal = await runCropAgent({ farmContext });
        const diseaseSignal = await runDiseaseAgent({ cropSignal, weatherSignal });
        const timeline = await runPlannerAgent({
            date: dateString,
            farmContext,
            weatherSignal,
            cropSignal,
            diseaseSignal,
            yesterdayReview,
        });

        // Generate phase-based timeline
        const phaseTimeline = generatePhaseTimeline(farmContext, dateString);

        const enrichedTimeline = {
            ...timeline,
            ...phaseTimeline,
            farmer_id: farmContext.farmerId,
            farm_id: farmContext.farmId,
            farm_name: farmContext.farmName,
            location: farmContext.location,
            weather_summary: weatherSignal.forecastSummary,
            risk_alerts: weatherSignal.riskAlerts,
            crop_stage: cropSignal.growthStage,
            disease_risk: diseaseSignal,
            generated_at: new Date().toISOString(),
        };

        const record = await memoryService.upsertTimeline(farmContext.farmerId, dateString, enrichedTimeline);
        console.log("Timeline generated successfully for user:", farmContext.farmerId || farmContext.farmId);
        
        return {
            record,
            timeline: enrichedTimeline,
            farmContext,
        };
    } catch (error) {
        console.error("Timeline generation error:", error.message);
        // Return fallback timeline on error
        const fallbackTimeline = generatePhaseTimeline(farmContext, dateString);
        fallbackTimeline.status = "ready";
        fallbackTimeline.message = "Fallback timeline generated due to temporary AI unavailability.";
        fallbackTimeline.weather_summary = "Use moderate irrigation and monitor pest activity daily.";
        fallbackTimeline.risk_alerts = ["Watch humidity-related fungal risk", "Inspect leaves every evening"];
        
        const record = await memoryService.upsertTimeline(farmContext.farmerId, dateString, fallbackTimeline).catch(() => null);
        
        return {
            record,
            timeline: fallbackTimeline,
            farmContext,
        };
    }
}

async function generateDailyTimelines({ date } = {}) {
    const contexts = await memoryService.listFarmContexts();
    const outputs = [];
    for (const context of contexts) {
        try {
            const result = await generateTimelineForFarmer({ farmerId: context.farmerId || context.farmId, date });
            outputs.push(result.timeline);
        } catch (error) {
            console.error("Error generating timeline for farm:", context.farmId, error.message);
        }
    }
    return outputs;
}

async function getTodayTimeline(farmerId) {
    const today = memoryService.isoDate();
    const existing = await memoryService.getTimelineByDate(farmerId || null, today);
    if (existing) {
        return existing.timeline_json || existing.timelineJson || existing;
    }
    return null;
}

async function getWeekTimeline(farmerId) {
    const start = memoryService.isoDate();
    const end = memoryService.addDays(start, 6);
    const rows = await memoryService.listTimelinesForRange(farmerId || null, start, end);
    return rows.map((row) => row.timeline_json || row.timelineJson || row);
}

async function updateTaskStatus({ farmerId, date, taskIndex, completed }) {
    const updated = await memoryService.updateTaskCompletion(farmerId || null, date || memoryService.isoDate(), Number(taskIndex), completed);
    return updated?.timeline_json || updated?.timelineJson || null;
}

module.exports = {
    generateTimelineForFarmer,
    generateTimeline: generateTimelineForFarmer,
    generateDailyTimelines,
    generateTimelineForAllActiveUsers: generateDailyTimelines,
    getTodayTimeline,
    getWeekTimeline,
    updateTaskStatus,
};
