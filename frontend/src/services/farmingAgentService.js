const SUPPORTED_CROPS = ["Paddy", "Wheat", "Maize", "Cotton"];

const CROP_NOTES = {
  Paddy: {
    sowing: "Maintain shallow standing water after transplanting.",
    fertilizer: "Focus split nitrogen doses to avoid lodging.",
    harvest: "Drain field before harvest for better grain quality.",
  },
  Wheat: {
    sowing: "Ensure uniform seed depth for even germination.",
    fertilizer: "Top-dress nitrogen at crown root initiation.",
    harvest: "Harvest when grains are hard and straw turns golden.",
  },
  Maize: {
    sowing: "Maintain row spacing for better cob development.",
    fertilizer: "Apply nitrogen during knee-high growth stage.",
    harvest: "Harvest when husk dries and kernels harden.",
  },
  Cotton: {
    sowing: "Use proper spacing to reduce pest pressure.",
    fertilizer: "Balanced NPK is important for boll formation.",
    harvest: "Pick mature open bolls in multiple rounds.",
  },
};

function normalizeCrop(crop) {
  const wanted = String(crop || "").trim().toLowerCase();
  const found = SUPPORTED_CROPS.find((item) => item.toLowerCase() === wanted);
  return found || "Paddy";
}

function getGrowthStage(day, totalDays) {
  const ratio = day / Math.max(totalDays, 1);
  if (ratio <= 0.14) return "Soil Preparation";
  if (ratio <= 0.26) return "Sowing";
  if (ratio <= 0.72) return "Vegetative Growth";
  if (ratio <= 0.9) return "Maturity";
  return "Harvest/Post-Harvest";
}

function ruleTaskForDay(crop, day, totalDays) {
  const stage = getGrowthStage(day, totalDays);
  const notes = CROP_NOTES[crop] || CROP_NOTES.Paddy;

  if (stage === "Soil Preparation") {
    const options = [
      {
        task: "Field leveling and bund repair",
        description: "Level soil, repair channels, and remove crop residues.",
        expectedOutcome: "Uniform water distribution and better root establishment.",
      },
      {
        task: "Soil moisture and pH check",
        description: "Check topsoil moisture and soil test report before sowing.",
        expectedOutcome: "Right input decisions before planting.",
      },
    ];
    return options[(day - 1) % options.length];
  }

  if (stage === "Sowing") {
    const options = [
      {
        task: "Sowing and seed spacing verification",
        description: `${notes.sowing} Verify row spacing and seed quality.`,
        expectedOutcome: "Even plant population and healthier initial growth.",
      },
      {
        task: "Early irrigation setup",
        description: "Give controlled irrigation based on soil moisture.",
        expectedOutcome: "Improved germination and early root growth.",
      },
    ];
    return options[(day - 1) % options.length];
  }

  if (stage === "Vegetative Growth") {
    const cycle = [
      {
        task: "Irrigation schedule check",
        description: "Inspect field moisture and irrigate in morning if needed.",
        expectedOutcome: "Stable vegetative growth with lower stress.",
      },
      {
        task: "Fertilizer split application",
        description: `${notes.fertilizer} Apply recommended dose per acre.`,
        expectedOutcome: "Improved nutrient uptake and stronger crop growth.",
      },
      {
        task: "Weed control and field sanitation",
        description: "Remove weeds near root zone and maintain clean bunds.",
        expectedOutcome: "Reduced nutrient competition and pest shelter.",
      },
      {
        task: "Pest and disease scouting",
        description: "Inspect 20 random plants and record leaf/stem issues.",
        expectedOutcome: "Early detection and timely correction.",
      },
    ];
    return cycle[(day - 1) % cycle.length];
  }

  if (stage === "Maturity") {
    const options = [
      {
        task: "Canopy and grain/boll monitoring",
        description: "Assess maturity signs and reduce excess irrigation.",
        expectedOutcome: "Better quality produce and reduced lodging/rot risk.",
      },
      {
        task: "Harvest readiness planning",
        description: "Prepare labor, tools, sacks, and transport plan.",
        expectedOutcome: "Smooth harvest operations with low losses.",
      },
    ];
    return options[(day - 1) % options.length];
  }

  const postHarvest = [
    {
      task: "Harvest operation",
      description: `${notes.harvest}`,
      expectedOutcome: "Harvest completed with minimal quality loss.",
    },
    {
      task: "Drying and grading",
      description: "Dry produce to safe moisture and separate by grade.",
      expectedOutcome: "Better storage and improved market value.",
    },
    {
      task: "Storage and selling decision",
      description: "Store safely and monitor mandi prices before selling.",
      expectedOutcome: "Lower post-harvest loss and better price realization.",
    },
  ];
  return postHarvest[(day - 1) % postHarvest.length];
}

export function createLifecyclePlan(cropInput, totalDays = 50) {
  const crop = normalizeCrop(cropInput);
  const list = [];
  for (let day = 1; day <= totalDays; day += 1) {
    const payload = ruleTaskForDay(crop, day, totalDays);
    list.push({
      day,
      crop,
      stage: getGrowthStage(day, totalDays),
      task: payload.task,
      description: payload.description,
      expectedOutcome: payload.expectedOutcome,
      status: "pending",
      image: null,
      ai_feedback: "Awaiting farmer action for today.",
    });
  }
  return list;
}

export function calculateProgress(records) {
  const total = records.length;
  const completed = records.filter((item) => item.status === "completed").length;
  const skipped = records.filter((item) => item.status === "skipped").length;
  const good = total > 0 ? Math.round((completed / total) * 100) : 0;
  const missed = total > 0 ? Math.round((skipped / total) * 100) : 0;
  const message =
    skipped >= 3
      ? "You missed critical steps. This may affect yield."
      : completed >= Math.max(3, Math.floor(total * 0.7))
        ? "Great work! Your farm is on track."
        : `You have completed ${good}% of tasks successfully`;
  return { total, completed, skipped, good, missed, message };
}

export function formatWeeks(totalDays) {
  const fullWeeks = Math.floor(totalDays / 7);
  const remainingDays = totalDays % 7;
  const text = `${fullWeeks} Weeks ${remainingDays} Day${remainingDays === 1 ? "" : "s"}`;
  const groups = [];
  for (let week = 1; week <= fullWeeks; week += 1) {
    const start = (week - 1) * 7 + 1;
    const end = week * 7;
    groups.push({ key: `Week ${week}`, label: `Week ${week}`, start, end });
  }
  if (remainingDays > 0) {
    groups.push({
      key: "Remaining Days",
      label: "Remaining Days",
      start: fullWeeks * 7 + 1,
      end: totalDays,
    });
  }
  return { text, groups };
}

export function getDaysForGroup(records, group) {
  return records.filter((item) => item.day >= group.start && item.day <= group.end);
}

export function analyzeImageMock(fileName, dayItem) {
  const lower = String(fileName || "").toLowerCase();
  let condition = "Good";
  let growthStage = dayItem?.stage || "Vegetative Growth";
  const mistakes = [];
  let recommendation = "Crop looks healthy. Continue current schedule.";

  if (lower.includes("dry") || lower.includes("yellow")) {
    condition = "Average";
    mistakes.push("Low water stress signs");
    recommendation = "Crop looks healthy but slightly dry. Increase irrigation.";
  }

  if (lower.includes("pest") || lower.includes("spot") || lower.includes("disease")) {
    condition = "Poor";
    mistakes.push("Possible pest or disease symptoms");
    recommendation = "Possible pest pressure. Inspect leaves and apply advised treatment quickly.";
  }

  if (lower.includes("weed")) {
    condition = condition === "Poor" ? "Poor" : "Average";
    mistakes.push("Weed competition visible");
    recommendation = "Do weed removal soon to protect nutrient uptake.";
  }

  if (mistakes.length === 0) {
    mistakes.push("No major visual mistake found");
  }

  return {
    condition,
    growth_stage: growthStage,
    mistakes,
    recommendation,
    ai_feedback: `${recommendation} Stage: ${growthStage}.`,
  };
}

export function nextSevenDayPlan(records, fromDay) {
  return records
    .filter((item) => item.day > fromDay)
    .slice(0, 7)
    .map((item) => ({
      day: item.day,
      task: item.task,
      description: item.description,
      expectedOutcome: item.expectedOutcome,
    }));
}

export function extendPlanIfNeeded(project, extraDays = 14) {
  if (!project || project.extended) return project;
  const current = Number(project.currentDay || 1);
  if (current < project.totalDays - 1) return project;

  const crop = normalizeCrop(project.crop);
  const start = project.totalDays + 1;
  const newTotal = project.totalDays + extraDays;
  const extension = [];

  for (let day = start; day <= newTotal; day += 1) {
    const isStorage = (day - start) % 3 === 1;
    const isSelling = (day - start) % 3 === 2;
    const payload = isStorage
      ? {
          task: "Storage quality management",
          description: "Monitor storage moisture, pest entry, and bag condition.",
          expectedOutcome: "Reduced post-harvest loss.",
        }
      : isSelling
        ? {
            task: "Market and selling guidance",
            description: "Compare mandi prices and sell in profitable batches.",
            expectedOutcome: "Improved profit realization.",
          }
        : {
            task: "Harvest completion review",
            description: "Finalize remaining harvest and field cleanup.",
            expectedOutcome: "Clean transition to post-harvest phase.",
          };
    extension.push({
      day,
      crop,
      stage: "Harvest/Post-Harvest",
      ...payload,
      status: "pending",
      image: null,
      ai_feedback: "Post-harvest guidance activated.",
    });
  }

  return {
    ...project,
    totalDays: newTotal,
    extended: true,
    records: [...project.records, ...extension],
  };
}

export function buildStructuredOutput({ dayItem, records, currentGroup }) {
  const progress = calculateProgress(records);
  return {
    day: dayItem.day,
    task: dayItem.task,
    status: dayItem.status,
    progress: {
      good: `${progress.good}%`,
      missed: `${progress.missed}%`,
    },
    week: currentGroup?.label || `Week ${Math.ceil(dayItem.day / 7)}`,
    ai_feedback: dayItem.ai_feedback,
    next_7_days_plan: nextSevenDayPlan(records, dayItem.day),
  };
}

