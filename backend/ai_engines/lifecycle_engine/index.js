const { generateStructuredJson } = require("../../services/geminiService");

/**
 * Day-wise crop lifecycle timeline (relative to sowing or start date).
 */
async function generateLifecycle(input) {
    const {
        cropName = "Paddy",
        location = "",
        sowingDate = "",
        farmType = "field",
        durationDays = 120,
    } = input;

    const systemAddendum = `Return ONLY valid JSON:
{
  "days": [
    {
      "dayOffset": 0,
      "title": "string",
      "tasks": ["string"],
      "milestones": ["string"]
    }
  ],
  "harvestPrediction": { "estimatedDayOffset": 0, "confidence": 0-100 },
  "storageRecommendation": "string"
}
Use dayOffset from day 0 = land preparation. Include key days: land prep, seed, sowing, irrigation milestones, fertilizer, pest checks, harvest.`;

    const userContent = `Crop: ${cropName}, Location: ${location}, Sowing date (if any): ${sowingDate}, Farm type: ${farmType}, Approximate crop duration days: ${durationDays}.
Generate a DAY-WISE plan for Indian conditions.`;

    const data = await generateStructuredJson(systemAddendum, userContent);
    const days = Array.isArray(data.days) ? data.days : [];
    return {
        days: days.sort((a, b) => (a.dayOffset || 0) - (b.dayOffset || 0)),
        harvestPrediction: data.harvestPrediction || {},
        storageRecommendation: data.storageRecommendation || "",
        raw: data,
    };
}

module.exports = { generateLifecycle };
