const { generateStructuredJson } = require("../../services/geminiService");

/**
 * Stage-wise fertilizer plan; weather can adjust timing/dosage hints.
 */
async function planFertilizer(input) {
    const {
        cropName = "",
        areaHa = 1,
        soilNPK = {},
        weatherSummary = "",
        currentStage = "vegetative",
    } = input;

    const systemAddendum = `Return ONLY valid JSON:
{
  "schedule": [
    {
      "stage": "base|vegetative|flowering|yield",
      "window": "string",
      "products": ["string"],
      "notes": "string"
    }
  ],
  "weatherAdjustments": ["string"]
}`;

    const userContent = `Build stage-wise fertilizer schedule for crop: ${cropName}, area ${areaHa} ha.
Soil NPK context: ${JSON.stringify(soilNPK)}
Current stage: ${currentStage}
Weather context: ${weatherSummary}`;

    const data = await generateStructuredJson(systemAddendum, userContent);
    return {
        schedule: Array.isArray(data.schedule) ? data.schedule : [],
        weatherAdjustments: Array.isArray(data.weatherAdjustments) ? data.weatherAdjustments : [],
        raw: data,
    };
}

module.exports = { planFertilizer };
