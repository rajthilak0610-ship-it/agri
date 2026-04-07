const { generateStructuredJson } = require("../../services/geminiService");

async function getStorageAdvice(input) {
    const { farmType = "field", cropName = "", quantity = "", climate = "" } = input;

    const systemAddendum = `Return ONLY valid JSON:
{
  "strategy": "string",
  "facility": "warehouse|cold_storage|home_refrigeration|shade_nets|other",
  "checklist": ["string"],
  "riskNotes": ["string"]
}`;

    const userContent = `Storage planning for Indian agriculture.
Farm type: ${farmType} (field|greenhouse|pot|terrace)
Crop: ${cropName}
Quantity/context: ${quantity}
Climate/season: ${climate}
Map: field farming -> warehouse; greenhouse -> cold storage; pot farming -> home refrigeration style advice.`;

    const data = await generateStructuredJson(systemAddendum, userContent);
    return {
        strategy: data.strategy || "",
        facility: data.facility || "warehouse",
        checklist: Array.isArray(data.checklist) ? data.checklist : [],
        riskNotes: Array.isArray(data.riskNotes) ? data.riskNotes : [],
        raw: data,
    };
}

module.exports = { getStorageAdvice };
