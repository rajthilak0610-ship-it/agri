function calculateGrowthStage(crop = {}) {
    if (crop.stage) return crop.stage;
    if (!crop.sowingDate) return "planning";

    const plantedAt = new Date(crop.sowingDate);
    if (Number.isNaN(plantedAt.getTime())) return "planning";

    const diffDays = Math.max(0, Math.floor((Date.now() - plantedAt.getTime()) / (1000 * 60 * 60 * 24)));
    if (diffDays <= 10) return "germination";
    if (diffDays <= 30) return "vegetative";
    if (diffDays <= 60) return "growth";
    if (diffDays <= 90) return "flowering";
    if (diffDays <= 120) return "grain_fill";
    return "harvest_ready";
}

function stageTaskHint(stage) {
    const hints = {
        planning: "Confirm field preparation and crop selection inputs.",
        germination: "Protect early sprouts and keep moisture light but consistent.",
        vegetative: "Support leaf growth and watch nutrient balance closely.",
        growth: "Maintain irrigation rhythm and monitor canopy health.",
        flowering: "Avoid stress and protect the crop from disease and nutrient interruption.",
        grain_fill: "Preserve yield quality and keep water decisions precise.",
        harvest_ready: "Prepare harvest labor, storage, and a dry collection window.",
    };
    return hints[stage] || "Maintain normal crop monitoring.";
}

async function runCropAgent({ farmContext }) {
    const crop = farmContext.crop || {
        cropName: "Paddy",
        sowingDate: null,
        stage: "planning",
    };
    const growthStage = calculateGrowthStage(crop);
    return {
        cropId: crop.id || null,
        cropName: crop.cropName || "Paddy",
        sowingDate: crop.sowingDate || null,
        growthStage,
        stageHint: stageTaskHint(growthStage),
        farmType: farmContext.farmType || "field",
    };
}

module.exports = {
    runCropAgent,
};
