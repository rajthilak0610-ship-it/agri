(function () {
  const CROP_DATABASE = {
    Rambutan: {
      name: "Rambutan",
      scientificName: "Nephelium lappaceum",
      growthDays: 1825,
      stages: [{ day: 1, stage: "Planting" }, { day: 120, stage: "Early Growth" }, { day: 420, stage: "Vegetative" }, { day: 1825, stage: "Harvest" }],
      waterNeeds: "Moderate-high, regular moisture in summer",
      soilType: "Deep loamy or laterite with organic matter",
      climate: "Kerala suitable",
      yield: "Rs80,000-1.2L /acre/yr",
      risks: "Flower drop in heat stress",
      fertilizer: "NPK split dose + compost every quarter",
      diseaseRisks: "Anthracnose, stem canker",
    },
    "Dragon fruit": {
      name: "Dragon fruit",
      scientificName: "Hylocereus undatus",
      growthDays: 540,
      stages: [{ day: 1, stage: "Planting" }, { day: 45, stage: "Early Growth" }, { day: 150, stage: "Vegetative" }, { day: 540, stage: "Harvest" }],
      waterNeeds: "Low-moderate, drip preferred",
      soilType: "Well-drained sandy loam, pH 5.5-7.0",
      climate: "Kerala suitable",
      yield: "Rs60,000-90,000 /acre/yr",
      risks: "Root rot in waterlogging",
      fertilizer: "Balanced NPK with micronutrients",
      diseaseRisks: "Fungal stem spots, mealy bugs",
    },
    Mangosteen: {
      name: "Mangosteen",
      scientificName: "Garcinia mangostana",
      growthDays: 2920,
      stages: [{ day: 1, stage: "Planting" }, { day: 210, stage: "Early Growth" }, { day: 950, stage: "Vegetative" }, { day: 2920, stage: "Harvest" }],
      waterNeeds: "Consistent moisture and shade in early years",
      soilType: "Deep loamy, acidic-rich organic soil",
      climate: "Kerala suitable",
      yield: "Rs1.5L-2.5L /acre/yr",
      risks: "Slow establishment and root stress",
      fertilizer: "Organic manure + low salt fertilizers",
      diseaseRisks: "Leaf blight, fruit borer",
    },
    Nutmeg: {
      name: "Nutmeg",
      scientificName: "Myristica fragrans",
      growthDays: 2555,
      stages: [{ day: 1, stage: "Planting" }, { day: 180, stage: "Early Growth" }, { day: 700, stage: "Vegetative" }, { day: 2555, stage: "Harvest" }],
      waterNeeds: "Moderate with drainage",
      soilType: "Well-drained clay loam/laterite",
      climate: "Kerala suitable",
      yield: "Rs70,000-1.0L /acre/yr",
      risks: "Water stagnation injury",
      fertilizer: "FYM + NPK twice a year",
      diseaseRisks: "Fruit rot, dieback",
    },
    Vanilla: {
      name: "Vanilla",
      scientificName: "Vanilla planifolia",
      growthDays: 730,
      stages: [{ day: 1, stage: "Planting" }, { day: 35, stage: "Early Growth" }, { day: 170, stage: "Vegetative" }, { day: 730, stage: "Harvest" }],
      waterNeeds: "Frequent light irrigation in dry months",
      soilType: "Organic-rich loam with shade support",
      climate: "Kerala suitable",
      yield: "Rs1.2L-2.0L /acre/yr",
      risks: "High labor for pollination",
      fertilizer: "Organic manure + foliar nutrition",
      diseaseRisks: "Fusarium wilt, stem rot",
    },
    "Basil (export quality)": {
      name: "Basil",
      scientificName: "Ocimum basilicum",
      growthDays: 90,
      stages: [{ day: 1, stage: "Planting" }, { day: 14, stage: "Early Growth" }, { day: 35, stage: "Vegetative" }, { day: 90, stage: "Harvest" }],
      waterNeeds: "Light daily irrigation",
      soilType: "Sandy loam with compost",
      climate: "Kerala suitable",
      yield: "Rs90,000-1.5L /acre/yr",
      risks: "Leaf yellowing in excess rain",
      fertilizer: "Nitrogen-rich soluble feed",
      diseaseRisks: "Powdery mildew, aphids",
    },
    "Moringa (drumstick)": {
      name: "Moringa",
      scientificName: "Moringa oleifera",
      growthDays: 240,
      stages: [{ day: 1, stage: "Planting" }, { day: 20, stage: "Early Growth" }, { day: 75, stage: "Vegetative" }, { day: 240, stage: "Harvest" }],
      waterNeeds: "Low-moderate",
      soilType: "Well-drained loam/laterite",
      climate: "Kerala suitable",
      yield: "Rs50,000-75,000 /acre/yr",
      risks: "Flower drop in heavy rain",
      fertilizer: "Basal compost + N top dressing",
      diseaseRisks: "Fruit fly, leaf webber",
    },
    Stevia: {
      name: "Stevia",
      scientificName: "Stevia rebaudiana",
      growthDays: 150,
      stages: [{ day: 1, stage: "Planting" }, { day: 15, stage: "Early Growth" }, { day: 45, stage: "Vegetative" }, { day: 150, stage: "Harvest" }],
      waterNeeds: "Regular but not excessive",
      soilType: "Sandy loam, good drainage",
      climate: "Kerala suitable",
      yield: "Rs1.0L-1.8L /acre/yr",
      risks: "Root stress in standing water",
      fertilizer: "Compost + NPK 19:19:19 spray",
      diseaseRisks: "Root rot, leaf spot",
    },
    "Paddy (rice)": {
      name: "Paddy",
      scientificName: "Oryza sativa",
      growthDays: 120,
      stages: [{ day: 1, stage: "Planting" }, { day: 20, stage: "Early Growth" }, { day: 55, stage: "Vegetative" }, { day: 120, stage: "Harvest" }],
      waterNeeds: "High standing water in key stages",
      soilType: "Clayey to loam, water-retentive",
      climate: "Kerala suitable",
      yield: "Rs10,000-15,000 /acre/season",
      risks: "Lodging in heavy wind/rain",
      fertilizer: "Urea split + DAP basal + MOP topdress",
      diseaseRisks: "Blast, sheath blight, stem borer",
    },
    "Tapioca (kappa)": {
      name: "Tapioca",
      scientificName: "Manihot esculenta",
      growthDays: 300,
      stages: [{ day: 1, stage: "Planting" }, { day: 30, stage: "Early Growth" }, { day: 110, stage: "Vegetative" }, { day: 300, stage: "Harvest" }],
      waterNeeds: "Moderate",
      soilType: "Sandy loam and laterite",
      climate: "Kerala suitable",
      yield: "Rs8,000-12,000 /acre/yr",
      risks: "Nutrient depletion in repeated cycle",
      fertilizer: "NPK with potash emphasis",
      diseaseRisks: "Mosaic virus, mealy bug",
    },
    Coconut: {
      name: "Coconut",
      scientificName: "Cocos nucifera",
      growthDays: 2555,
      stages: [{ day: 1, stage: "Planting" }, { day: 120, stage: "Early Growth" }, { day: 600, stage: "Vegetative" }, { day: 2555, stage: "Harvest" }],
      waterNeeds: "Moderate, basin irrigation in summer",
      soilType: "Sandy loam to laterite",
      climate: "Kerala suitable",
      yield: "Rs18,000-25,000 /acre/yr",
      risks: "Drought stress in peak summer",
      fertilizer: "FYM + NPK + MgSO4 annually",
      diseaseRisks: "Bud rot, rhinoceros beetle",
    },
  };

  const stageStepsEl = document.getElementById("stageSteps");
  const taskListEl = document.getElementById("taskList");
  const insightListEl = document.getElementById("insightList");
  const recommendationListEl = document.getElementById("recommendationList");
  const progressEl = document.getElementById("timelineProgress");
  const currentStageLineEl = document.getElementById("currentStageLine");
  const cropNameEl = document.getElementById("cropName");
  const cropScientificEl = document.getElementById("cropScientific");
  const cropRevenueEl = document.getElementById("cropRevenue");
  const aiConfidenceEl = document.getElementById("aiConfidence");
  const imageResultEl = document.getElementById("imageResult");
  const uploadEl = document.getElementById("leafUpload");

  function getSelectedCropName() {
    const raw = localStorage.getItem("selectedCrop") || "Rambutan";
    return CROP_DATABASE[raw] ? raw : "Rambutan";
  }

  function getOrCreateStartDate(crop) {
    const key = "selectedCropStartDate";
    const existing = localStorage.getItem(key);
    if (existing) return new Date(existing);
    const simulatedDaysAgo = Math.max(3, Math.floor(crop.growthDays * 0.28));
    const dt = new Date(Date.now() - simulatedDaysAgo * 24 * 60 * 60 * 1000);
    localStorage.setItem(key, dt.toISOString());
    return dt;
  }

  function diffDays(a, b) {
    const oneDay = 24 * 60 * 60 * 1000;
    return Math.max(1, Math.floor((b.getTime() - a.getTime()) / oneDay) + 1);
  }

  function getCurrentStage(crop, dayCount) {
    let current = crop.stages[0];
    for (let i = 0; i < crop.stages.length; i += 1) {
      if (dayCount >= crop.stages[i].day) current = crop.stages[i];
    }
    return current;
  }

  function renderHeader(crop) {
    cropNameEl.textContent = crop.name;
    cropScientificEl.textContent = crop.scientificName;
    cropRevenueEl.textContent = crop.yield;
  }

  function renderTimeline(crop, dayCount) {
    const ratio = Math.min(100, Math.round((dayCount / crop.growthDays) * 100));
    progressEl.style.width = ratio + "%";
    const stage = getCurrentStage(crop, dayCount);
    currentStageLineEl.textContent = "Day " + dayCount + " - " + stage.stage + " Stage";
    stageStepsEl.innerHTML = crop.stages
      .map((step) => {
        const active = dayCount >= step.day;
        return '<span class="chip" style="' + (active ? "border-color:#b7d7c0;background:#eaf8ef;color:#22633f;" : "") + '">' +
          "Day " + step.day + " " + step.stage +
          "</span>";
      })
      .join("");
  }

  function createTask(title, priority, status) {
    return { title, priority, status };
  }

  function generateTasks(crop, stageName, humidity) {
    const tasks = [];
    if (stageName === "Planting") {
      tasks.push(createTask("Irrigate for 20 minutes", "High", "Running"));
      tasks.push(createTask("Check seedling establishment", "Medium", "Pending"));
    } else if (stageName === "Early Growth") {
      tasks.push(createTask("Apply nitrogen fertilizer (light dose)", "High", "Running"));
      tasks.push(createTask("Remove early weeds near root zone", "Medium", "Pending"));
    } else if (stageName === "Vegetative") {
      tasks.push(createTask("Check leaf spots and pest incidence", "High", "Running"));
      tasks.push(createTask("Apply crop-specific nutrient spray", "Medium", "Pending"));
    } else {
      tasks.push(createTask("Plan harvest labor and storage", "High", "Running"));
      tasks.push(createTask("Inspect maturity and moisture before harvest", "Medium", "Pending"));
    }
    if (humidity > 82) tasks.push(createTask("Do fungal risk field walk in evening", "High", "Pending"));
    return tasks;
  }

  function renderTasks(tasks) {
    taskListEl.innerHTML = tasks
      .map((task) => {
        const p = task.priority.toLowerCase();
        const s = task.status.toLowerCase();
        return (
          '<div class="item">' +
          '<div class="item-head">' +
          '<span class="title">' + task.title + "</span>" +
          '<span class="tag ' + p + '">' + task.priority + "</span>" +
          "</div>" +
          '<div class="meta"><span class="tag ' + s + '">' + task.status + "</span></div>" +
          "</div>"
        );
      })
      .join("");
  }

  function generateInsights(crop, dayCount, humidity, soilMoisture) {
    const list = [];
    if (humidity >= 80) list.push("High humidity in Kerala -> fungal risk detected");
    if (soilMoisture <= 42) list.push("Soil moisture dropping -> irrigation needed");
    if (dayCount > crop.growthDays * 0.7) list.push("Crop entering late cycle -> focus on harvest quality");
    list.push("Monitor " + crop.diseaseRisks.toLowerCase() + " this week");
    return list.slice(0, 3);
  }

  function renderInsights(insights) {
    insightListEl.innerHTML = insights
      .map((insight) => '<div class="item"><div class="title">' + insight + "</div></div>")
      .join("");
  }

  function renderRecommendations(crop) {
    const recs = [
      "Fertilizer suggestion: " + crop.fertilizer,
      "Irrigation plan: " + crop.waterNeeds,
      "Risk alert: " + crop.risks,
      "Disease watch: " + crop.diseaseRisks,
    ];
    recommendationListEl.innerHTML = recs
      .map((rec) => '<div class="item"><div class="title">' + rec + "</div></div>")
      .join("");
  }

  function updateAiConfidence(dayCount, crop) {
    const base = 78 + Math.min(14, Math.floor((dayCount / crop.growthDays) * 20));
    aiConfidenceEl.textContent = "AI Confidence Score: " + base + "%";
  }

  function setupImageSimulation() {
    uploadEl.addEventListener("change", function () {
      const file = uploadEl.files && uploadEl.files[0];
      if (!file) return;
      const healthy = Math.random() > 0.45;
      const confidence = 80 + Math.floor(Math.random() * 16);
      const result = healthy ? "Healthy crop detected" : "Leaf shows early fungal infection";
      imageResultEl.textContent = result + " - Confidence " + confidence + "%";
    });
  }

  function run() {
    const cropName = getSelectedCropName();
    const crop = CROP_DATABASE[cropName] || CROP_DATABASE.Rambutan;
    const startDate = getOrCreateStartDate(crop);
    let humidity = 79;
    let soilMoisture = 47;

    renderHeader(crop);

    const refresh = function () {
      const today = new Date();
      const dayCount = diffDays(startDate, today);
      const stage = getCurrentStage(crop, dayCount);
      humidity = Math.max(66, Math.min(92, humidity + (Math.random() * 4 - 2)));
      soilMoisture = Math.max(34, Math.min(78, soilMoisture + (Math.random() * 6 - 3)));

      renderTimeline(crop, dayCount);
      renderTasks(generateTasks(crop, stage.stage, humidity));
      renderInsights(generateInsights(crop, dayCount, humidity, soilMoisture));
      renderRecommendations(crop);
      updateAiConfidence(dayCount, crop);
    };

    refresh();
    setupImageSimulation();
    setInterval(refresh, 12000);
  }

  run();
})();

