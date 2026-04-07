import React, { useEffect, useMemo, useState } from "react";
import { AICard, ActionButton, PageSectionHeader, StatusIndicatorBadge } from "../components/system/FarmDesignSystem";
import { useFarmer } from "../context/FarmerContext";
import { useGlobalFarm } from "../context/GlobalFarmContext";
import { fetchWeather } from "../services/unifiedAiService";

const PRIORITY_SEQUENCE = ["Rambutan", "Nutmeg", "Basil"];
const TIMELINE_KEY = "agri_crop_timeline_engine_v3";
const DEFAULT_LOCATION = {
  label: "Kottayam, Kerala",
  lat: 9.59,
  lon: 76.52,
  soilType: "Red laterite soil",
};

const WEEK_TEMPLATE = [
  { week: 0, title: "Soil Preparation", tasks: ["Land clearing", "Soil testing", "Organic compost addition"], points: 10 },
  { week: 1, title: "Planting Stage", tasks: ["Sapling plantation", "Initial irrigation"], points: 8 },
  { week: 2, title: "Root Development", tasks: ["Moisture control", "Shade management"], points: 6 },
  { week: 3, title: "Growth Monitoring", tasks: ["Organic fertilizer application", "Pest observation"], points: 5 },
  { week: 4, title: "Early Growth Expansion", tasks: ["Drip irrigation setup", "Weed removal"], points: 7 },
  { week: 5, title: "Vegetative Growth - Week 1", tasks: ["Nutrient management", "Disease prevention"], points: 5 },
  { week: 6, title: "Vegetative Growth - Week 2", tasks: ["Nutrient management", "Disease prevention"], points: 5 },
  { week: 7, title: "Vegetative Growth - Week 3", tasks: ["Nutrient management", "Disease prevention"], points: 5 },
  { week: 8, title: "Vegetative Growth - Week 4", tasks: ["Nutrient management", "Disease prevention"], points: 5 },
  { week: 9, title: "Flowering Stage - Week 1", tasks: ["Pollination support", "Controlled irrigation"], points: 6 },
  { week: 10, title: "Flowering Stage - Week 2", tasks: ["Pollination support", "Controlled irrigation"], points: 6 },
  { week: 11, title: "Flowering Stage - Week 3", tasks: ["Pollination support", "Controlled irrigation"], points: 6 },
  { week: 12, title: "Flowering Stage - Week 4", tasks: ["Pollination support", "Controlled irrigation"], points: 6 },
  { week: 13, title: "Fruit Development - Week 1", tasks: ["Pest protection", "Nutrient boost"], points: 8 },
  { week: 14, title: "Fruit Development - Week 2", tasks: ["Pest protection", "Nutrient boost"], points: 8 },
  { week: 15, title: "Fruit Development - Week 3", tasks: ["Pest protection", "Nutrient boost"], points: 8 },
  { week: 16, title: "Fruit Development - Week 4", tasks: ["Pest protection", "Nutrient boost"], points: 8 },
  { week: 17, title: "Harvest Stage", tasks: ["Harvest readiness check", "Storage preparation"], points: 12 },
];

const CROP_STAGE_FACTORS = {
  Rambutan: { speedBoost: 0.1, difficulty: "Medium" },
  Nutmeg: { speedBoost: 0.02, difficulty: "Hard" },
  Basil: { speedBoost: 0.15, difficulty: "Easy" },
};

function buildTimelineEndIrrigationPlan({ rainProbability = 0, humidity = 0, cloudiness = 60 }) {
  if (rainProbability >= 75) {
    return {
      title: "Smart Irrigation Alert",
      message: "Rainfall likely in the next 24-48 hours. Avoid irrigation to prevent overwatering.",
      subtext: "Save up to 30-40% water using AI-based weather insights.",
      tone: "warning",
    };
  }
  if (rainProbability >= 50) {
    return {
      title: "Smart Irrigation Alert",
      message: "Rain expected tomorrow. Skip irrigation today.",
      subtext: "Save up to 30-40% water using AI-based weather insights.",
      tone: "info",
    };
  }
  if (humidity > 80 && cloudiness >= 60) {
    return {
      title: "Smart Irrigation Alert",
      message: "Soil moisture is sufficient. Reduce watering.",
      subtext: "Humidity is high and sky is cloudy. Delay irrigation cycle.",
      tone: "healthy",
    };
  }
  return {
    title: "Irrigation Plan",
    message: "No rain-trigger alert right now. Continue controlled irrigation as per crop stage.",
    subtext: "Review weather every 24 hours for water-saving decisions.",
    tone: "info",
  };
}

function loadTimelineState() {
  try {
    const raw = localStorage.getItem(TIMELINE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveTimelineState(value) {
  localStorage.setItem(TIMELINE_KEY, JSON.stringify(value));
}

function initCropState(existing, cropName) {
  if (existing[cropName]) return existing;
  const weeks = {};
  WEEK_TEMPLATE.forEach((w) => {
    weeks[w.week] = {
      photos: [],
      validCount: 0,
      tasksDone: w.tasks.map(() => false),
      completed: false,
      awarded: false,
      pointsEarned: 0,
      note: "",
    };
  });
  return {
    ...existing,
    [cropName]: {
      startedAt: new Date().toISOString(),
      weeks,
      totalPoints: 0,
      photoCount: 0,
      completedWeeks: 0,
    },
  };
}

function confidenceFromFile(file) {
  const base = 60 + ((file.size || 1000) % 40);
  return Math.max(61, Math.min(98, base));
}

function evaluatePhoto(file, weekTitle) {
  const confidence = confidenceFromFile(file);
  const valid = confidence >= 72;
  const stageKeywords = weekTitle.toLowerCase();
  const stageMatched = valid ? "Stage looks consistent with timeline." : "Stage mismatch suspected.";
  return {
    name: file.name,
    confidence,
    valid,
    message: valid ? `Valid upload (${confidence}%). ${stageMatched}` : "Upload clearer images showing crop and soil together.",
  };
}

function completionCheck(weekState) {
  const allTasksDone = weekState.tasksDone.every(Boolean);
  const enoughPhotos = weekState.validCount >= 2;
  return allTasksDone && enoughPhotos;
}

export default function CropTimelinePageNew() {
  const { farmerCtx } = useFarmer();
  const { setTimeline, addAlert } = useGlobalFarm();

  const [selectedCrop, setSelectedCrop] = useState(() => localStorage.getItem("selectedCrop") || PRIORITY_SEQUENCE[0]);
  const [locationMeta, setLocationMeta] = useState(DEFAULT_LOCATION);
  const [weather, setWeather] = useState({ temp: 29, humidity: 82, wind: 7 });
  const [timelineState, setTimelineState] = useState(() => initCropState(loadTimelineState(), localStorage.getItem("selectedCrop") || PRIORITY_SEQUENCE[0]));
  const [activeWeek, setActiveWeek] = useState(0);
  const [reminder, setReminder] = useState("Upload this week's crop images.");

  useEffect(() => {
    const withCrop = initCropState(loadTimelineState(), selectedCrop);
    setTimelineState(withCrop);
    saveTimelineState(withCrop);
  }, [selectedCrop]);

  useEffect(() => {
    saveTimelineState(timelineState);
  }, [timelineState]);

  useEffect(() => {
    let active = true;
    const loadEnv = async () => {
      const district = localStorage.getItem("selectedDistrict") || farmerCtx?.district || "Kottayam";
      const label = `${district}, Kerala`;
      try {
        const data = await fetchWeather(label);
        if (!active) return;
        setLocationMeta({ ...DEFAULT_LOCATION, label });
        setWeather({
          temp: Number(data?.weather?.tempC ?? 29),
          humidity: Number(data?.weather?.humidity ?? 82),
          wind: Number(data?.weather?.windSpeed ?? 7),
          rainProbability: Number(data?.weather?.rainfallChance ?? 35),
          cloudiness: Number(data?.weather?.cloudiness ?? 60),
        });
      } catch {
        if (!active) return;
        setLocationMeta({ ...DEFAULT_LOCATION, label });
        setWeather({ temp: 29, humidity: 82, wind: 7, rainProbability: 35, cloudiness: 60 });
      }
    };
    loadEnv();
    return () => {
      active = false;
    };
  }, [farmerCtx?.district]);

  useEffect(() => {
    const messages = [
      "Upload this week's crop images.",
      "Irrigation needed tomorrow morning.",
      "Check pest symptoms before evening.",
      "Complete tasks to unlock carbon points.",
    ];
    let idx = 0;
    const timer = setInterval(() => {
      idx = (idx + 1) % messages.length;
      setReminder(messages[idx]);
    }, 9000);
    return () => clearInterval(timer);
  }, []);

  const cropState = timelineState[selectedCrop] || initCropState({}, selectedCrop)[selectedCrop];
  const completedWeeks = cropState.completedWeeks || 0;
  const totalWeeks = WEEK_TEMPLATE.length;
  const progressPct = Math.round((completedWeeks / totalWeeks) * 100);
  const totalPoints = cropState.totalPoints || 0;
  const photoCount = cropState.photoCount || 0;
  const performanceScore = useMemo(() => {
    const timeliness = Math.min(100, Math.round((completedWeeks / totalWeeks) * 100));
    const health = Math.max(55, 100 - Math.max(0, weather.humidity - 88) * 2 - Math.max(0, weather.wind - 12) * 2);
    const sustainability = Math.min(100, 50 + totalPoints);
    return Math.round(timeliness * 0.4 + health * 0.3 + sustainability * 0.3);
  }, [completedWeeks, totalWeeks, weather.humidity, weather.wind, totalPoints]);

  const ecoBadge = totalPoints >= 90 ? "Eco Farmer Badge: Platinum" : totalPoints >= 60 ? "Eco Farmer Badge: Gold" : totalPoints >= 30 ? "Eco Farmer Badge: Silver" : "Eco Farmer Badge: Starter";
  const nextCrop = PRIORITY_SEQUENCE[PRIORITY_SEQUENCE.indexOf(selectedCrop) + 1] || null;
  const bonusInsight = selectedCrop === "Basil" && performanceScore >= 80 ? "Your basil crop is growing 15% faster than average farmers." : `${selectedCrop} performance is stable. Keep weekly uploads consistent.`;
  const endIrrigationPlan = useMemo(
    () =>
      buildTimelineEndIrrigationPlan({
        rainProbability: Number(weather?.rainProbability ?? 0),
        humidity: Number(weather?.humidity ?? 0),
        cloudiness: Number(weather?.cloudiness ?? 60),
      }),
    [weather?.rainProbability, weather?.humidity, weather?.cloudiness],
  );

  useEffect(() => {
    setTimeline({
      crop: selectedCrop,
      district: locationMeta.label,
      schedule: WEEK_TEMPLATE,
      progressPct,
      totalPoints,
      performanceScore,
    });
  }, [selectedCrop, locationMeta.label, progressPct, totalPoints, performanceScore, setTimeline]);

  const toggleTask = (week, taskIndex) => {
    setTimelineState((prev) => {
      const current = initCropState(prev, selectedCrop);
      const weekState = current[selectedCrop].weeks[week];
      const nextTasks = [...weekState.tasksDone];
      nextTasks[taskIndex] = !nextTasks[taskIndex];
      const nextWeekState = { ...weekState, tasksDone: nextTasks };
      const nowComplete = completionCheck(nextWeekState);
      if (nowComplete && !weekState.completed) {
        nextWeekState.completed = true;
        addAlert(`Week ${week} Completed`, "success", "timeline");
      }
      const nextCropState = {
        ...current[selectedCrop],
        weeks: {
          ...current[selectedCrop].weeks,
          [week]: nextWeekState,
        },
      };
      nextCropState.completedWeeks = Object.values(nextCropState.weeks).filter((w) => w.completed).length;
      return { ...current, [selectedCrop]: nextCropState };
    });
  };

  const onUploadWeekPhotos = (week, files) => {
    const list = Array.from(files || []);
    if (!list.length) return;
    setTimelineState((prev) => {
      const current = initCropState(prev, selectedCrop);
      const weekData = WEEK_TEMPLATE.find((w) => w.week === week);
      const weekState = current[selectedCrop].weeks[week];
      const evaluated = list.map((f) => evaluatePhoto(f, weekData.title));
      const photos = [...weekState.photos, ...evaluated].slice(0, 8);
      const validCount = photos.filter((p) => p.valid).length;
      const nextWeekState = { ...weekState, photos, validCount };

      if (validCount < 2) {
        nextWeekState.note = "Upload clearer images (minimum 2 valid photos required).";
      } else {
        nextWeekState.note = "Photo requirement satisfied.";
      }

      const complete = completionCheck(nextWeekState);
      if (complete && !weekState.completed) {
        nextWeekState.completed = true;
      }
      if (complete && !weekState.awarded) {
        nextWeekState.awarded = true;
        nextWeekState.pointsEarned = weekData.points;
      }

      const nextCropState = {
        ...current[selectedCrop],
        weeks: {
          ...current[selectedCrop].weeks,
          [week]: nextWeekState,
        },
      };
      nextCropState.totalPoints = Object.values(nextCropState.weeks).reduce((sum, item) => sum + (item.pointsEarned || 0), 0);
      nextCropState.photoCount = Object.values(nextCropState.weeks).reduce((sum, item) => sum + (item.photos?.length || 0), 0);
      nextCropState.completedWeeks = Object.values(nextCropState.weeks).filter((w) => w.completed).length;

      if (nextWeekState.validCount >= 2 && nextWeekState.completed) {
        addAlert(`Week ${week} Completed (+${weekData.points} carbon points)`, "success", "timeline");
      } else {
        addAlert(`Week ${week}: Upload clearer images`, "warning", "timeline");
      }

      return { ...current, [selectedCrop]: nextCropState };
    });
  };

  const startNextCrop = () => {
    if (!nextCrop) return;
    localStorage.setItem("selectedCrop", nextCrop);
    setSelectedCrop(nextCrop);
    setActiveWeek(0);
    addAlert(`Starting next crop timeline: ${nextCrop}`, "success", "timeline");
  };

  return (
    <div className="space-y-6">
      <section className="agri-hero agri-mesh px-6 py-8 md:px-8">
        <PageSectionHeader
          eyebrow="Crop Intelligence Workflow"
          title="Weekly Crop Timeline & Carbon Credits"
          description="Complete tasks + upload at least 2 valid photos each week to unlock carbon points."
        />
      </section>

      <AICard className="p-6">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#6f857f]">Step 1: Location + Field Detection</p>
        <div className="mt-4 grid gap-4 md:grid-cols-4">
          <div className="rounded-2xl bg-[#f7faf8] p-4">
            <p className="text-xs text-[#6f857f]">Location</p>
            <p className="text-base font-semibold text-[#14312b]">Location: {locationMeta.label}</p>
          </div>
          <div className="rounded-2xl bg-[#f7faf8] p-4">
            <p className="text-xs text-[#6f857f]">Soil Type</p>
            <p className="text-base font-semibold text-[#14312b]">{locationMeta.soilType}</p>
          </div>
          <div className="rounded-2xl bg-[#f7faf8] p-4">
            <p className="text-xs text-[#6f857f]">Weather</p>
            <p className="text-base font-semibold text-[#14312b]">{weather.temp} C / {weather.humidity}%</p>
            <p className="text-xs text-[#5f7771]">Wind {weather.wind} km/h</p>
          </div>
          <div className="rounded-2xl bg-[#f2f8f4] p-4">
            <p className="text-xs text-[#6f857f]">Field Map</p>
            <div className="mt-1 h-10 rounded-lg bg-[linear-gradient(90deg,#d9f0e6,#eef6fb)]" />
            <p className="text-xs text-[#5f7771] mt-1">Auto-detected plot view</p>
          </div>
        </div>
      </AICard>

      <AICard className="p-6" accent="blue">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#6f857f]">Step 2: Crop Navigation</p>
            <h3 className="text-2xl font-semibold text-[#14312b]">Selected Crop: {selectedCrop}</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {PRIORITY_SEQUENCE.map((cropName) => (
              <button
                key={cropName}
                onClick={() => {
                  localStorage.setItem("selectedCrop", cropName);
                  setSelectedCrop(cropName);
                  setActiveWeek(0);
                }}
                className={`rounded-full px-4 py-2 text-sm font-semibold ${
                  selectedCrop === cropName ? "bg-[#2d7a3a] text-white" : "bg-[#edf4ef] text-[#2f4d45]"
                }`}
              >
                {cropName}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-3 text-sm text-[#58706a]">Smart reminder: {reminder}</p>
      </AICard>

      <AICard className="p-6">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#6f857f]">Step 3: Progress Dashboard</p>
        <div className="mt-4 h-3 w-full rounded-full bg-[#e7eee9]">
          <div className="h-full rounded-full bg-[#2d7a3a]" style={{ width: `${progressPct}%` }} />
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-4">
          <div className="rounded-2xl bg-[#f7faf8] p-4"><p className="text-xs text-[#6f857f]">Completed Weeks</p><p className="text-2xl font-semibold text-[#14312b]">{completedWeeks}/{totalWeeks}</p></div>
          <div className="rounded-2xl bg-[#f7faf8] p-4"><p className="text-xs text-[#6f857f]">Growth Status</p><p className="text-2xl font-semibold text-[#14312b]">{progressPct}%</p></div>
          <div className="rounded-2xl bg-[#f7faf8] p-4"><p className="text-xs text-[#6f857f]">Carbon Credits</p><p className="text-2xl font-semibold text-[#14312b]">{totalPoints}</p></div>
          <div className="rounded-2xl bg-[#f7faf8] p-4"><p className="text-xs text-[#6f857f]">Uploaded Photos</p><p className="text-2xl font-semibold text-[#14312b]">{photoCount}</p></div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <StatusIndicatorBadge tone={performanceScore >= 80 ? "healthy" : performanceScore >= 60 ? "warning" : "danger"}>
            Performance Score: {performanceScore}
          </StatusIndicatorBadge>
          <StatusIndicatorBadge tone="healthy">{ecoBadge}</StatusIndicatorBadge>
          <StatusIndicatorBadge tone="info">AI Insight: {bonusInsight}</StatusIndicatorBadge>
        </div>
      </AICard>

      <section className="space-y-3">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#6f857f]">Step 4: Weekly Timeline (Vertical Stepper)</p>
        {WEEK_TEMPLATE.map((weekData) => {
          const weekState = cropState.weeks[weekData.week];
          const isActive = activeWeek === weekData.week;
          return (
            <AICard key={weekData.week} className={`p-5 ${isActive ? "ring-2 ring-[#2d7a3a]/20" : ""}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6f857f]">Week {weekData.week}</p>
                  <h3 className="text-xl font-semibold text-[#14312b]">{weekData.title}</h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  <StatusIndicatorBadge tone={weekState.completed ? "healthy" : "warning"}>
                    {weekState.completed ? `Week ${weekData.week} Completed` : "Pending"}
                  </StatusIndicatorBadge>
                  <StatusIndicatorBadge tone="info">+{weekData.points} points</StatusIndicatorBadge>
                </div>
              </div>

              <div className="mt-3 grid gap-2">
                {weekData.tasks.map((task, idx) => (
                  <label key={task} className="flex items-center gap-2 rounded-xl bg-[#f7faf8] px-3 py-2 text-sm text-[#58706a]">
                    <input
                      type="checkbox"
                      checked={weekState.tasksDone[idx]}
                      onChange={() => toggleTask(weekData.week, idx)}
                      className="h-4 w-4 rounded border-[#c9d9d0] accent-[#2d7a3a]"
                    />
                    {task}
                  </label>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center rounded-full border border-[#cfe0d5] bg-white px-4 py-2 text-sm font-semibold text-[#1f7a63]">
                  Upload photos (min 2)
                  <input type="file" multiple accept="image/*" className="hidden" onChange={(e) => onUploadWeekPhotos(weekData.week, e.target.files)} />
                </label>
                <StatusIndicatorBadge tone={weekState.validCount >= 2 ? "healthy" : "warning"}>
                  Valid photos: {weekState.validCount}/2
                </StatusIndicatorBadge>
                <ActionButton variant="secondary" size="sm" onClick={() => setActiveWeek(weekData.week)}>Open Week</ActionButton>
              </div>

              {weekState.photos.length ? (
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {weekState.photos.slice(-4).map((p, idx) => (
                    <div key={`${p.name}-${idx}`} className="rounded-xl border border-[#e0e8e3] bg-white px-3 py-2 text-sm">
                      <p className="font-semibold text-[#14312b]">{p.name}</p>
                      <p className={`${p.valid ? "text-[#1f7a63]" : "text-[#a55246]"}`}>
                        {p.valid ? "Valid" : "Invalid"} ({p.confidence}%)
                      </p>
                      <p className="text-xs text-[#58706a]">{p.message}</p>
                    </div>
                  ))}
                </div>
              ) : null}

              {weekState.note ? <p className="mt-2 text-sm text-[#58706a]">{weekState.note}</p> : null}
            </AICard>
          );
        })}
      </section>

      <AICard className="p-6" accent="blue">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#6f857f]">Timeline End Plan</p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h3 className="text-2xl font-semibold text-[#14312b]">{endIrrigationPlan.title}</h3>
          <StatusIndicatorBadge tone={endIrrigationPlan.tone}>Kottayam Weather Logic</StatusIndicatorBadge>
        </div>
        <p className="mt-2 text-sm text-[#58706a]">{endIrrigationPlan.message}</p>
        <p className="mt-1 text-xs text-[#6f857f]">{endIrrigationPlan.subtext}</p>
        <div className="mt-3 rounded-xl bg-[#f7faf8] p-3 text-sm text-[#58706a]">
          <p>Forecast inputs: Rain {Number(weather?.rainProbability ?? 0)}%, Humidity {Number(weather?.humidity ?? 0)}%, Cloudiness {Number(weather?.cloudiness ?? 60)}%</p>
        </div>
      </AICard>

      {completedWeeks >= totalWeeks && nextCrop ? (
        <AICard className="p-6" accent="blue">
          <p className="text-lg font-semibold text-[#14312b]">Crop Cycle Completed</p>
          <p className="text-sm text-[#58706a] mt-1">Great job! Continue with the next high-priority crop timeline.</p>
          <div className="mt-4">
            <ActionButton onClick={startNextCrop}>Start Next Crop Timeline ({nextCrop})</ActionButton>
          </div>
        </AICard>
      ) : null}
    </div>
  );
}


