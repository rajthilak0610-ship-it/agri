const { generateStructuredJson } = require("../../services/geminiService");

/**
 * Crop recommendation from soil + environment inputs.
 */
async function recommendCrops(input) {
    const {
        soilReport = "",
        npk = {},
        ph = 7,
        rainfallMm = 0,
        location = "",
        fieldType = "field",
    } = input;

    const systemAddendum = `Return ONLY valid JSON:
{
  "crops": [ { "name": "string", "confidence": 0-100, "reason": "string" } ],
  "topPick": "string",
  "notes": "string"
}`;

    const userContent = `Recommend top crops for Indian agriculture.
Soil report: ${soilReport}
NPK: ${JSON.stringify(npk)}
pH: ${ph}
Annual/seasonal rainfall mm (estimate): ${rainfallMm}
Location: ${location}
Field type: ${fieldType} (field|greenhouse|pot|terrace)`;

    const data = await generateStructuredJson(systemAddendum, userContent);
    const crops = Array.isArray(data.crops) ? data.crops : [];
    return {
        crops: crops.slice(0, 5),
        topPick: data.topPick || (crops[0]?.name ?? ""),
        notes: data.notes || "",
        raw: data,
    };
}

module.exports = { recommendCrops };
