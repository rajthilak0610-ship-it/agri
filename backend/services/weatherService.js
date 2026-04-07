const axios = require("axios");

async function getWeatherByLocation(location, apiKey) {
    const url = "https://api.openweathermap.org/data/2.5/weather";
    const response = await axios.get(url, {
        params: {
            q: location,
            appid: apiKey,
            units: "metric",
        },
        timeout: 15000,
    });

    const data = response.data;
    return {
        location: `${data.name}, ${data.sys?.country || ""}`.trim(),
        temperatureC: data.main?.temp,
        humidity: data.main?.humidity,
        windSpeed: data.wind?.speed,
        pressure: data.main?.pressure,
        condition: data.weather?.[0]?.main || "Unknown",
        description: data.weather?.[0]?.description || "",
        rainfall: data.rain?.["1h"] || data.rain?.["3h"] || 0,
    };
}

module.exports = { getWeatherByLocation };

