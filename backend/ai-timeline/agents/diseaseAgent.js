function stageBaseRisk(stage) {
    switch (stage) {
        case "germination":
            return 20;
        case "vegetative":
            return 35;
        case "growth":
            return 45;
        case "flowering":
            return 55;
        case "grain_fill":
            return 40;
        case "harvest_ready":
            return 25;
        default:
            return 30;
    }
}

async function runDiseaseAgent({ cropSignal, weatherSignal }) {
    const humidity = weatherSignal.metrics?.avgHumidity || weatherSignal.current?.humidity || 60;
    const rainProbability = weatherSignal.metrics?.rainProbability || 0;
    const baseRisk = stageBaseRisk(cropSignal.growthStage);
    let riskScore = baseRisk;

    if (humidity >= 82) riskScore += 22;
    else if (humidity >= 70) riskScore += 10;

    if (rainProbability >= 60) riskScore += 15;
    if ((weatherSignal.metrics?.maxTempC || 0) >= 35) riskScore += 6;

    riskScore = Math.max(0, Math.min(100, riskScore));

    let level = "low";
    if (riskScore >= 70) level = "high";
    else if (riskScore >= 45) level = "medium";

    const likelyDiseases =
        level === "high"
            ? ["leaf spot", "fungal blight"]
            : level === "medium"
              ? ["early fungal stress"]
              : ["no strong disease signal"];

    return {
        riskScore,
        level,
        likelyDiseases,
        advisory:
            level === "high"
                ? "Humidity and crop stage together raise disease pressure. Preventive spray and leaf inspection should be prioritized."
                : level === "medium"
                  ? "Disease pressure is building. Add a visual leaf inspection and keep airflow open."
                  : "Disease pressure is currently low, but regular scouting should continue.",
    };
}

module.exports = {
    runDiseaseAgent,
};
