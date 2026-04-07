const { getWeatherByLocation } = require("../../services/weatherService");
const { askAgriMind } = require("../../services/geminiService");

async function getWeatherIntelligence(location) {
    const key = process.env.OPENWEATHER_API_KEY;
    if (!key) {
        return { error: "OPENWEATHER_API_KEY missing", weather: null, advisory: null };
    }
    const weather = await getWeatherByLocation(location, key);
    const ai = await askAgriMind(
        `Analyze this weather for farmers in India and return practical advisory.\nLocation: ${location}\nWeather JSON: ${JSON.stringify(weather)}`
    );
    return {
        weather,
        weatherSummary: ai.summary,
        farmingImpact: ai.recommendations.join(" "),
        irrigationAdvice: ai.actionSteps.join(" "),
        alertLevel: ai.riskLevel,
        reply: ai.reply,
        detectedLanguage: ai.detectedLanguage,
    };
}

module.exports = { getWeatherIntelligence };
