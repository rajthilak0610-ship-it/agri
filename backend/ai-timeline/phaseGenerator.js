/**
 * Phase-based timeline generation for crop lifecycle
 * Based on crop type and weather patterns
 */

const CROP_PHASES = {
    rice: {
        landPreparation: 15,
        sowing: 5,
        growth: 90,
        harvest: 10,
        postHarvest: 10,
    },
    wheat: {
        landPreparation: 10,
        sowing: 7,
        growth: 120,
        harvest: 8,
        postHarvest: 10,
    },
    tomato: {
        landPreparation: 12,
        sowing: 30,
        growth: 60,
        harvest: 30,
        postHarvest: 5,
    },
    onion: {
        landPreparation: 10,
        sowing: 60,
        growth: 90,
        harvest: 15,
        postHarvest: 20,
    },
    potato: {
        landPreparation: 12,
        sowing: 5,
        growth: 75,
        harvest: 10,
        postHarvest: 20,
    },
    cabbage: {
        landPreparation: 10,
        sowing: 30,
        growth: 60,
        harvest: 20,
        postHarvest: 10,
    },
    cotton: {
        landPreparation: 15,
        sowing: 10,
        growth: 150,
        harvest: 30,
        postHarvest: 15,
    },
    sugarcane: {
        landPreparation: 20,
        sowing: 15,
        growth: 300,
        harvest: 30,
        postHarvest: 20,
    },
};

function generatePhase1LandPreparation(farmContext) {
    return {
        phase: 1,
        name: "Land Preparation",
        color: "green",
        icon: "tractor",
        description: "Prepare soil and equipment for planting",
        milestones: [
            {
                title: "Soil Test & Nutrient Analysis",
                description: "Conduct soil testing to determine pH, NPK levels, and organic matter.",
                daysFromStart: 1,
                instruction: `Collect soil samples from 5-6 spots across your field at 15cm depth. Mix samples and send for lab analysis. Cost: ₹300-500.`,
                voiceInstruction: "Conduct soil testing within the first 24 hours of land preparation.",
                duration: "2-3 days",
                priority: "high",
            },
            {
                title: "Field Clearance & Ploughing",
                description: `Remove crop residue and plough field 2-3 times for soil aeration.`,
                daysFromStart: 2,
                instruction: "Use tractor plough or manual labour. Depth: 20-25cm. Cost: ₹800-1200/acre.",
                voiceInstruction: "Begin field clearance and deep ploughing for soil preparation.",
                duration: "3-5 days",
                priority: "high",
            },
            {
                title: "Leveling & Bund Repair",
                description: "Level field to prevent water logging and repair/construct field bunds.",
                daysFromStart: 5,
                instruction: "Ensure uniform field level. Repair bunds if water retention needed.",
                voiceInstruction: "Level the field to ensure even water distribution.",
                duration: "2-3 days",
                priority: "medium",
            },
            {
                title: "Calculate Fertilizer Requirement",
                description: `Based on soil report and crop type, calculate fertilizer in local units (bags/quintal).`,
                daysFromStart: 3,
                instruction: "Use soil report + crop needs. Example: 3 bags urea (50kg), 2 bags DAP per acre.",
                voiceInstruction: "Calculate the exact fertilizer quantity needed based on your soil type.",
                duration: "1 day",
                priority: "high",
            },
            {
                title: "Monitor Weather Window",
                description: "Check forecast for best planting window (avoid heavy rain in next phase).",
                daysFromStart: 7,
                instruction: "Review 7-day forecast. Ideal: 2 days before monsoon or irrigation water availability.",
                voiceInstruction: "Check the weather forecast for an ideal planting window.",
                duration: "Continuous",
                priority: "high",
            },
        ],
    };
}

function generatePhase2Sowing(farmContext, crop) {
    return {
        phase: 2,
        name: "Sowing",
        color: "green",
        icon: "sprout",
        description: "Sow seeds at optimal density and spacing",
        milestones: [
            {
                title: "Seed Selection & Treatment",
                description: `Select certified seeds of suitable variety. Treat with fungicide if needed.`,
                daysFromStart: 1,
                instruction: `Variety: For rice, use certified varieties like ADT45, IR64. Seed rate: 20-25 kg/acre for rice.`,
                voiceInstruction: "Select high-quality certified seeds and treat them with fungicide.",
                duration: "1 day",
                priority: "high",
            },
            {
                title: "Nursery Preparation (if applicable)",
                description: "Prepare nursery beds for seedlings 3-4 weeks before main field sowing.",
                daysFromStart: 2,
                instruction: "Bed size: 100 sq.m for 1 acre main field. Apply compost + FYM.",
                voiceInstruction: "Prepare nursery beds for seed germination.",
                duration: "3-5 days",
                priority: "medium",
            },
            {
                title: "Main Field Application - Spacing Diagram",
                description: "Follow recommended spacing for optimal plant density and light penetration.",
                daysFromStart: 5,
                instruction: `Rice row spacing: 20cm between rows, 10-15cm between plants. Tomato: 60x60cm hills. See attached diagram.`,
                voiceInstruction: "Follow the spacing diagram provided in your farm plan.",
                duration: "5-7 days",
                priority: "high",
            },
            {
                title: "Water & Soil Preparation",
                description: "Ensure soil moisture and standing water level as per crop requirement.",
                daysFromStart: 3,
                instruction: "Rice: 2-3 cm standing water 1 day before transplanting. Pulse crops: dry sowing preferred.",
                voiceInstruction: "Prepare the field with proper moisture levels.",
                duration: "1-2 days",
                priority: "high",
            },
        ],
    };
}

function generatePhase3Growth(farmContext, crop) {
    // Growth phase has weekly checkpoints
    const growthPhase = {
        phase: 3,
        name: "Growth",
        color: "amber",
        icon: "leaf",
        description: "Monitor crop health weekly during vegetative and reproductive growth",
        color_range: "amber",
        milestones: [],
    };

    const weeks = Math.floor((CROP_PHASES[crop.cropName?.toLowerCase()] || CROP_PHASES.rice).growth / 7);
    
    for (let week = 1; week <= Math.min(weeks, 12); week++) {
        growthPhase.milestones.push({
            title: `Week ${week} Crop Check`,
            description: `Monitor ${crop.cropName || "crop"} health signs and pest incidence in week ${week}.`,
            daysFromStart: (week - 1) * 7 + 1,
            instruction: `Walk through field. Look for: leaf color (yellowing?), pest presence, disease spots. Record observations.`,
            healthChecklist: [
                "Leaf color: green and healthy",
                "Plant height matches expected stage",
                "No yellow/brown spots (disease signs)",
                "No visible pest damage",
                "Soil moisture adequate",
            ],
            pestAlerts: `Monitor for common pests: aphids, armyworms, spider mites.`,
            wateringSchedule: `Week ${week}: ${week % 2 === 0 ? "Irrigate every 4-5 days" : "Reduce irrigation, natural rainfall sufficient"}`,
            voiceInstruction: `Week ${week} health check: inspect leaves for discoloration, count visible pests, check soil moisture.`,
            duration: "2-3 hours",
            priority: week <= 3 ? "high" : "medium",
        });
    }
    
    return growthPhase;
}

function generatePhase4Harvest(farmContext, crop) {
    return {
        phase: 4,
        name: "Harvest",
        color: "red",
        icon: "scythe",
        description: "Harvest crop at optimal maturity and manage yield",
        milestones: [
            {
                title: "Readiness Checklist",
                description: "Confirm crop maturity indicators before harvest.",
                daysFromStart: 1,
                instruction: `Rice maturity: 85% grains turned golden. Visual: color change, grain hardness test (nail test). Feel grain between fingers - should not dent easily.`,
                readinessChecklist: [
                    "Grain color changed to golden/brown",
                    "70-80% of grain heads drooping",
                    "Grain is hard and does not dent with nail",
                    "Moisture content: 20-22% (ideal for harvesting)",
                    "Field is adequately dry (no water logging)",
                ],
                voiceInstruction: "Perform the crop readiness checklist before harvest.",
                duration: "1-2 days",
                priority: "high",
            },
            {
                title: "Harvest Operations",
                description: "Harvest crop using appropriate method - manual or mechanical.",
                daysFromStart: 2,
                instruction: "Manual: Sickle/scythe for rice/wheat. Mechanical: Combine harvester (₹2000-3000/acre rental). Ensure minimal grain loss.",
                yieldEstimate: `Based on rainfall, field history: Expected yield = 40-50 quintals rice/acre. Actual: Will confirm post-harvest.`,
                voiceInstruction: "Begin harvest operations carefully to minimize grain loss.",
                duration: "5-7 days",
                priority: "high",
            },
            {
                title: "Mandi Rate Alert",
                description: "Track market prices for optimal selling timing.",
                daysFromStart: 3,
                instruction: "Check: AGMARKNET.gov.in for daily rates in your region mandi. Current rate may vary ±₹50/quintal.",
                mandiPriceAlert: `Expected: ₹1800-2200/quintal rice. Check local mandi before selling.`,
                voiceInstruction: "Check current mandi rates in your local market.",
                duration: "1 day",
                priority: "medium",
            },
        ],
    };
}

function generatePhase5PostHarvest(farmContext, crop) {
    return {
        phase: 5,
        name: "Post-Harvest",
        color: "blue",
        icon: "package",
        description: "Store produce and plan rotation for next season",
        milestones: [
            {
                title: "Grain Drying & Storage",
                description: "Dry grain to safe moisture (12-14%) and store properly to prevent fungal growth.",
                daysFromStart: 1,
                instruction: "Sun-dry on concrete floor for 2-3 days. Moisture test: grain should not break easily. Store in gunny bags in ventilated conditions. Apply neem powder (2%) to prevent pests.",
                storageGuide: "Use airtight bins for long-term storage. Ensure cool, dry place. Check monthly for pest/mold.",
                voiceInstruction: "Dry grain properly to 12-14% moisture, then store in ventilated containers.",
                duration: "3-4 days",
                priority: "high",
            },
            {
                title: "Crop Residue Management",
                description: "Manage field residue to improve soil health for next crop.",
                daysFromStart: 5,
                instruction: "Option 1: In-situ composting - chop straw, mix with soil. Option 2: Collect for animal feed. Option 3: Biochar making.",
                voiceInstruction: "Manage crop residue by composting or incorporation into soil.",
                duration: "5-7 days",
                priority: "medium",
            },
            {
                title: "Crop Rotation Planning",
                description: "Plan next crop to optimize soil health and disease management.",
                daysFromStart: 7,
                instruction: `Current crop: ${crop.cropName}. Recommended next crop: Pulse (moong, urad) for nitrogen fixation. Avoid same family crops back-to-back.`,
                rotationSuggestion: "Ideal rotation: Rice → Pulse → Oilseed. Benefits: Soil recovery, pest break, improved yields.",
                voiceInstruction: "Plan your next crop rotation based on soil health recommendations.",
                duration: "1-2 days",
                priority: "medium",
            },
        ],
    };
}

function generatePhaseTimeline(farmContext, date) {
    const crop = farmContext.crop || { cropName: "Rice" };
    const cropId = crop.cropName?.toLowerCase() || "rice";
    
    const phases = [
        generatePhase1LandPreparation(farmContext),
        generatePhase2Sowing(farmContext, crop),
        generatePhase3Growth(farmContext, crop),
        generatePhase4Harvest(farmContext, crop),
        generatePhase5PostHarvest(farmContext, crop),
    ];
    
    return {
        status: "active",
        date,
        crop: crop.cropName || "Rice",
        cropStage: crop.stage || "vegetative",
        location: farmContext.location || "Chennai",
        farmName: farmContext.farmName || "Demo Farm",
        totalDaysEstimate: Object.values(CROP_PHASES[cropId] || CROP_PHASES.rice).reduce((a, b) => a + b, 0),
        phases,
        generated_at: new Date().toISOString(),
    };
}

module.exports = {
    generatePhaseTimeline,
    generatePhase1LandPreparation,
    generatePhase2Sowing,
    generatePhase3Growth,
    generatePhase4Harvest,
    generatePhase5PostHarvest,
    CROP_PHASES,
};
