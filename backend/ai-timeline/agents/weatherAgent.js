const axios = require("axios");

function createAlert(level, type, message) {
    return { level, type, message };
}

function summarizeForecast(entries = []) {
    if (!entries.length) {
        return {
            forecastSummary: "Forecast unavailable. Use current conditions with caution.",
            riskAlerts: [createAlert("medium", "forecast_unavailable", "Forecast is unavailable, so field decisions should stay conservative.")],
            metrics: { maxTempC: null, minTempC: null, avgHumidity: null, rainfallNext24h: 0, rainProbability: 0 },
        };
    }

    const next24h = entries.slice(0, 8);
    const temps = next24h.map((item) => item.main?.temp).filter((value) => Number.isFinite(value));
    const humidities = next24h.map((item) => item.main?.humidity).filter((value) => Number.isFinite(value));
    const rainfall = next24h.reduce((sum, item) => sum + Number(item.rain?.["3h"] || 0), 0);
    const pop = next24h.reduce((max, item) => Math.max(max, Number(item.pop || 0)), 0);
    const conditions = new Set(next24h.map((item) => item.weather?.[0]?.main).filter(Boolean));

    const metrics = {
        maxTempC: temps.length ? Math.max(...temps) : null,
        minTempC: temps.length ? Math.min(...temps) : null,
        avgHumidity: humidities.length ? Math.round(humidities.reduce((sum, value) => sum + value, 0) / humidities.length) : null,
        rainfallNext24h: Number(rainfall.toFixed(1)),
        rainProbability: Math.round(pop * 100),
    };

    const riskAlerts = [];
    if (metrics.rainProbability >= 60 || metrics.rainfallNext24h >= 8) {
        riskAlerts.push(createAlert("high", "rain", "Rain is likely today, so irrigation should be reduced or skipped."));
    }
    if ((metrics.avgHumidity || 0) >= 82) {
        riskAlerts.push(createAlert("high", "humidity", "Humidity is high enough to increase fungal and leaf disease risk."));
    }
    if ((metrics.maxTempC || 0) >= 35) {
        riskAlerts.push(createAlert("high", "heat", "Heat stress is likely during peak afternoon hours."));
    }
    if (!riskAlerts.length) {
        riskAlerts.push(createAlert("low", "stable", "Weather looks stable for regular field work with normal caution."));
    }

    return {
        forecastSummary: `Conditions ahead: ${Array.from(conditions).join(", ") || "mixed weather"}, max ${metrics.maxTempC ?? "n/a"}°C, humidity ${metrics.avgHumidity ?? "n/a"}%, rain chance ${metrics.rainProbability}%.`,
        riskAlerts,
        metrics,
    };
}

async function runWeatherAgent({ location, apiKey }) {
    if (!apiKey) {
        return {
            location,
            current: null,
            forecastSummary: "Weather API key missing. Planning will use conservative assumptions.",
            riskAlerts: [createAlert("medium", "config", "OpenWeather key is missing, so live forecast adjustments are limited.")],
            metrics: { maxTempC: null, minTempC: null, avgHumidity: null, rainfallNext24h: 0, rainProbability: 0 },
        };
    }

    try {
        const [currentResponse, forecastResponse] = await Promise.all([
            axios.get("https://api.openweathermap.org/data/2.5/weather", {
                params: { q: location, appid: apiKey, units: "metric" },
                timeout: 15000,
            }),
            axios.get("https://api.openweathermap.org/data/2.5/forecast", {
                params: { q: location, appid: apiKey, units: "metric" },
                timeout: 15000,
            }),
        ]);

        const current = currentResponse.data;
        const currentSnapshot = {
            location: `${current.name}, ${current.sys?.country || ""}`.trim(),
            condition: current.weather?.[0]?.main || "Unknown",
            description: current.weather?.[0]?.description || "",
            temperatureC: current.main?.temp ?? null,
            humidity: current.main?.humidity ?? null,
            windSpeed: current.wind?.speed ?? null,
        };

        const summary = summarizeForecast(forecastResponse.data?.list || []);
        return {
            location: currentSnapshot.location || location,
            current: currentSnapshot,
            ...summary,
        };
    } catch (error) {
        return {
            location,
            current: null,
            forecastSummary: "Live weather fetch failed. The planner is using a cautious fallback weather profile.",
            riskAlerts: [createAlert("medium", "weather_fetch_failed", "Live forecast could not be fetched, so today's plan is conservative.")],
            metrics: { maxTempC: null, minTempC: null, avgHumidity: null, rainfallNext24h: 0, rainProbability: 0 },
            error: error.message,
        };
    }
}

module.exports = {
    runWeatherAgent,
};
