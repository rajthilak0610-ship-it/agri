import React, { useEffect, useState, useMemo, useCallback } from "react";
import {
  ArrowRight,
  BrainCircuit,
  CalendarCheck2,
  CheckCheck,
  CloudSun,
  Droplets,
  Leaf,
  Lock,
  MapPin,
  Mic,
  Plus,
  ShieldCheck,
  Sparkles,
  Sprout,
  Tractor,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useVoice } from "../lib/VoiceContext.jsx";
import { useUser } from "../context/UserContext.jsx";
import { API_BASE } from "../lib/api.js";
import SpeakButton from "../components/SpeakButton.jsx";
import LoginModal from "../components/LoginModal.jsx";
import {
  AICard,
  ActionButton,
  InsightWidget,
  PageSectionHeader,
  RecommendationCard,
  StatusIndicatorBadge,
} from "../components/system/FarmDesignSystem.jsx";
import { APP_EVENTS, FARM_EVENTS, emitAppEvent, onFarmEvent } from "../utils/appEvents.js";
import { useGlobalFarm } from "../context/GlobalFarmContext.jsx";
import { getAutoVideoPath } from "../utils/videoLoader.js";

const WEATHER_REFRESH_MS = 5 * 60 * 1000;
const TASK_REFRESH_MS = 10 * 60 * 1000;
const TIMELINE_REFRESH_MS = 10 * 60 * 1000;

function parseFarmerDataFromStorage() {
  try {
    const raw = localStorage.getItem("farmerData");
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (_error) {
    return {};
  }
}

function toNumber(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function resolveCoordinates(source) {
  if (!source || typeof source !== "object") return { lat: null, lon: null };
  const lat = toNumber(source.lat ?? source.latitude ?? source.location?.lat ?? source.location?.latitude);
  const lon = toNumber(source.lon ?? source.lng ?? source.longitude ?? source.location?.lon ?? source.location?.lng ?? source.location?.longitude);
  return { lat, lon };
}

function buildTodayTasks(weatherStats) {
  const hour = new Date().getHours();
  const rain = Number(weatherStats?.rainProbability ?? 0);
  const wind = Number(weatherStats?.windSpeed ?? 0);

  const morningTask = hour < 12
    ? "Morning irrigation check and moisture balancing."
    : "Next-morning irrigation planned from current field moisture.";
  const afternoonTask = hour >= 12 && hour < 17
    ? "Afternoon disease scan on lower leaves."
    : "Afternoon disease scan scheduled for warm hours.";
  const weatherTask = rain > 60
    ? "Rain alert: clean drainage channels before evening."
    : wind > 20
      ? "High wind watch: support weak stems and inspect lodging risk."
      : "Stable weather: proceed with nutrient and weed management.";

  return [
    { title: "Irrigation Action", detail: morningTask, status: "running" },
    { title: "Crop Safety Check", detail: afternoonTask, status: "pending" },
    { title: "Weather Trigger Task", detail: weatherTask, status: rain > 70 ? "running" : "completed" },
  ];
}

function buildTimelineInsights(weatherStats) {
  const temp = Number(weatherStats?.temperature ?? 30);
  const rain = Number(weatherStats?.rainProbability ?? 30);
  const wind = Number(weatherStats?.windSpeed ?? 10);
  const insights = [];

  if (temp >= 34) insights.push("High temperature detected -> irrigation recommended before 9 AM.");
  if (rain >= 60) insights.push("Rain probability is high -> postpone foliar spray and secure drainage.");
  if (wind >= 22) insights.push("Strong wind window -> avoid pesticide spraying in open field.");
  if (insights.length === 0) insights.push("Weather stable -> continue routine crop monitoring and split nutrition.");

  return insights;
}

function estimateFarmHealth({ weatherStats, soilScore = 64, cropStage = "vegetative" }) {
  const stageWeight = cropStage === "flowering" ? 6 : cropStage === "harvest" ? 4 : 8;
  const tempPenalty = Math.max(0, Math.abs((weatherStats?.temperature ?? 30) - 30) * 1.2);
  const rainPenalty = Math.max(0, ((weatherStats?.rainProbability ?? 30) - 50) * 0.3);
  const windPenalty = Math.max(0, ((weatherStats?.windSpeed ?? 10) - 18) * 0.5);
  const score = 58 + stageWeight + (Number(soilScore) * 0.35) - tempPenalty - rainPenalty - windPenalty;
  return Math.max(45, Math.min(96, Math.round(score)));
}

function buildIrrigationAlert(weatherStats, locationName) {
  const location = String(locationName || "").toLowerCase();
  const isKerala = location.includes("kerala");
  const isKottayam = location.includes("kottayam");
  const locationMatch = isKerala || isKottayam;

  const next24 = Number(weatherStats?.next24RainProbability ?? weatherStats?.rainProbability ?? 0);
  const next48 = Number(weatherStats?.next48RainProbability ?? next24);
  const humidity = Number(weatherStats?.humidity ?? 0);
  const cloudiness = Number(weatherStats?.cloudiness ?? 0);
  const thunderstormLikely = Boolean(weatherStats?.thunderstormLikely);

  if (!locationMatch) return null;

  if (thunderstormLikely || next48 >= 75) {
    return {
      title: "Smart Irrigation Alert",
      message: "Rainfall detected. Avoid irrigation to prevent overwatering.",
      subtext: "Save up to 30-40% water using AI-based weather insights.",
    };
  }

  if (next24 >= 50) {
    return {
      title: "Smart Irrigation Alert",
      message: "Rain expected tomorrow. Skip irrigation today.",
      subtext: "Save up to 30-40% water using AI-based weather insights.",
    };
  }

  if (humidity > 80 && cloudiness >= 60) {
    return {
      title: "Smart Irrigation Alert",
      message: "Soil moisture is sufficient. Reduce watering.",
      subtext: "Save up to 30-40% water using AI-based weather insights.",
    };
  }

  return null;
}


export default function FarmDashboard() {
  const navigate = useNavigate();
  const { 
    isLoggedIn,
    detectedLocation,
    locationLoading,
    farmerProfile, 
    selectedCrops, 
    dailyTimeline, 
    fetchTodayTimeline, 
    toggleTimelineTask,
    loadingState,
    timelineError
  } = useUser();
  const { t } = useTranslation();
  const { speak, speakMessage } = useVoice();
  const { weather, cksScore, soilData, crop, aiConversation, bootstrapped, loadDemoData } = useGlobalFarm();

  // NEW: Login modal state
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [farmerData, setFarmerData] = useState({});
  const [geoCoords, setGeoCoords] = useState({ lat: null, lon: null });
  const [weatherStats, setWeatherStats] = useState({
    temperature: null,
    rainProbability: null,
    windSpeed: null,
    humidity: null,
    cloudiness: null,
    next24RainProbability: null,
    next48RainProbability: null,
    thunderstormLikely: false,
    locationName: "",
    updatedAt: null,
  });
  const [timelineInsights, setTimelineInsights] = useState([]);
  const [irrigationAlert, setIrrigationAlert] = useState(null);
  const [showIrrigationAlert, setShowIrrigationAlert] = useState(false);
  const [heroVideoSrc, setHeroVideoSrc] = useState("https://videos.pexels.com/video-files/2533491/2533491-uhd_2560_1440_24fps.mp4");

  // ========== ALL HOOKS MUST RUN UNCONDITIONALLY ==========

  const openWeatherApiKey = import.meta.env.VITE_OPENWEATHER_API_KEY || "";

  useEffect(() => {
    const fromStorage = parseFarmerDataFromStorage();
    setFarmerData(fromStorage);
    const coords = resolveCoordinates(fromStorage);
    if (coords.lat !== null && coords.lon !== null) {
      setGeoCoords(coords);
      return;
    }
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGeoCoords({
          lat: position.coords.latitude,
          lon: position.coords.longitude,
        });
      },
      () => {
        // keep default if permission is denied
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 5 * 60 * 1000 },
    );
  }, []);

  const fetchWeatherData = useCallback(async () => {
    const farmerCoords = geoCoords.lat !== null && geoCoords.lon !== null;
    if (!farmerCoords && !detectedLocation?.location_name && !farmerProfile?.location_name) return;
    try {
      if (openWeatherApiKey && farmerCoords) {
        const forecastResponse = await fetch(
          `https://api.openweathermap.org/data/2.5/forecast?lat=${geoCoords.lat}&lon=${geoCoords.lon}&appid=${openWeatherApiKey}&units=metric`,
        );
        if (forecastResponse.ok) {
          const payload = await forecastResponse.json();
          const first = payload?.list?.[0] || {};
          const entries = Array.isArray(payload?.list) ? payload.list : [];
          const next24Entries = entries.slice(0, 8);
          const next48Entries = entries.slice(0, 16);
          const next24RainProbability = Math.round(
            next24Entries.reduce((max, item) => Math.max(max, Number(item?.pop || 0)), 0) * 100,
          );
          const next48RainProbability = Math.round(
            next48Entries.reduce((max, item) => Math.max(max, Number(item?.pop || 0)), 0) * 100,
          );
          const thunderstormLikely = next48Entries.some((item) =>
            String(item?.weather?.[0]?.main || "").toLowerCase().includes("thunderstorm"),
          );
          const rainProbability = Math.round((Number(first.pop) || 0) * 100);
          setWeatherStats({
            temperature: Math.round(first?.main?.temp ?? 30),
            rainProbability,
            windSpeed: Math.round((first?.wind?.speed ?? 3) * 3.6),
            humidity: Math.round(first?.main?.humidity ?? 82),
            cloudiness: Math.round(first?.clouds?.all ?? 60),
            next24RainProbability,
            next48RainProbability,
            thunderstormLikely,
            locationName: payload?.city?.name || detectedLocation?.location_name || "Kerala",
            updatedAt: Date.now(),
          });
          return;
        }
      }

      const locationName = farmerData?.location_name || detectedLocation?.location_name || farmerProfile?.location_name || "Kerala";
      const proxyResponse = await fetch(`${API_BASE}/weather?location=${encodeURIComponent(locationName)}`);
      if (!proxyResponse.ok) return;
      const proxyPayload = await proxyResponse.json();
      setWeatherStats({
        temperature: Math.round(proxyPayload?.weather?.tempC ?? 30),
        rainProbability: Math.round(proxyPayload?.weather?.rainfallChance ?? 35),
        windSpeed: Math.round(proxyPayload?.weather?.windSpeed ?? 10),
        humidity: Math.round(proxyPayload?.weather?.humidity ?? 82),
        cloudiness: Math.round(proxyPayload?.weather?.cloudiness ?? 65),
        next24RainProbability: Math.round(proxyPayload?.weather?.rainfallChance ?? 35),
        next48RainProbability: Math.round(proxyPayload?.weather?.rainfallChance ?? 35),
        thunderstormLikely: Boolean(proxyPayload?.weather?.thunderstorm ?? false),
        locationName,
        updatedAt: Date.now(),
      });
    } catch (_error) {
      // keep existing weather state on transient failures
    }
  }, [geoCoords.lat, geoCoords.lon, openWeatherApiKey, farmerData?.location_name, detectedLocation?.location_name, farmerProfile?.location_name]);

  useEffect(() => {
    fetchWeatherData();
    const timer = setInterval(fetchWeatherData, WEATHER_REFRESH_MS);
    return () => clearInterval(timer);
  }, [fetchWeatherData]);

  useEffect(() => {
    const recompute = () => {
      const nextTasks = buildTodayTasks(weatherStats);
      setTimelineInsights(buildTimelineInsights(weatherStats));
      return nextTasks;
    };
    recompute();
    const timer = setInterval(recompute, TASK_REFRESH_MS);
    return () => clearInterval(timer);
  }, [weatherStats]);

  const localizedTasks = useMemo(() => {
    const baseTasks = buildTodayTasks(weatherStats);
    return baseTasks.map((task) => ({
      title: task.title,
      detail: task.detail,
      status: task.status === "pending" ? "warning" : task.status === "completed" ? "healthy" : "info",
      workflowStatus: task.status,
    }));
  }, [weatherStats]);

  const localizedRecommendations = useMemo(() => [], [t]);
  const dynamicHealthScore = useMemo(
    () => estimateFarmHealth({ weatherStats, soilScore: soilData?.health_score, cropStage: "vegetative" }),
    [weatherStats, soilData?.health_score],
  );
  const currentWeatherValue = weatherStats.temperature !== null ? `${weatherStats.temperature}°C` : "--";
  const weatherDescription = weatherStats.temperature !== null
    ? `${t("mainPage.rain", { defaultValue: "Rain" })} ${weatherStats.rainProbability ?? 0}% • ${t("mainPage.wind", { defaultValue: "Wind" })} ${weatherStats.windSpeed ?? 0} km/h`
    : (weather?.weatherSummary || t("dashboard.weatherDesc"));

  useEffect(() => {
    if (isLoggedIn) {
      const welcomeMsg = t("dashboard.welcomeMessage");
      speak(welcomeMsg);
      speakMessage(welcomeMsg);
      emitAppEvent(APP_EVENTS.APP_SUCCESS, { message: welcomeMsg, variant: "success", silent: true });
    }
  }, [isLoggedIn, speak, speakMessage, t]);

  // Fetch timeline on mount if not already present
  useEffect(() => {
    if (farmerProfile && !dailyTimeline && !loadingState.timeline) {
      fetchTodayTimeline(farmerProfile.id);
    }
  }, [farmerProfile, dailyTimeline, loadingState.timeline, fetchTodayTimeline]);

  useEffect(() => {
    const off = onFarmEvent(FARM_EVENTS.DASHBOARD_REFRESH, () => {
      if (isLoggedIn && !loadingState.timeline) {
        fetchTodayTimeline();
      }
    });
    return off;
  }, [fetchTodayTimeline, isLoggedIn, loadingState.timeline]);

  useEffect(() => {
    if (!isLoggedIn) return undefined;
    const timer = setInterval(() => {
      fetchTodayTimeline();
      setTimelineInsights(buildTimelineInsights(weatherStats));
    }, TIMELINE_REFRESH_MS);
    return () => clearInterval(timer);
  }, [isLoggedIn, fetchTodayTimeline, weatherStats]);

  useEffect(() => {
    if (!isLoggedIn) {
      setShowIrrigationAlert(false);
      return;
    }
    if (!weatherStats?.updatedAt) return;
    const alert = buildIrrigationAlert(
      weatherStats, 
      weatherStats.locationName || farmerData?.location_name || "Kottayam, Kerala",
      t
    );
    setIrrigationAlert(alert);
    setShowIrrigationAlert(Boolean(alert));
  }, [isLoggedIn, weatherStats, farmerData?.location_name]);

  useEffect(() => {
    if (!showIrrigationAlert) return undefined;
    const timer = setTimeout(() => setShowIrrigationAlert(false), 6000);
    return () => clearTimeout(timer);
  }, [showIrrigationAlert]);

  useEffect(() => {
    let active = true;
    getAutoVideoPath()
      .then((path) => {
        if (active && path) setHeroVideoSrc(path);
      })
      .catch(() => {
        // keep current hero source
      });
    return () => {
      active = false;
    };
  }, []);

  const greetingText = t("dashboard.goodMorning", { name: farmerData?.name || farmerProfile?.name || "Farmer" });
  const locationText =
    weatherStats.locationName ||
    detectedLocation?.location_name ||
    farmerData?.location_name ||
    farmerProfile?.location_name ||
    "Kerala";
  const recentAdvice = aiConversation?.slice(-3).reverse() || [];

  // Derive timeline status per Problem 4 requirements
  // Derive timeline status per requirements (supports mock, backend, and generating states)
  const timelineStatus = useMemo(() => {
    if (loadingState.timeline) return "loading";
    if (timelineError) return "error";
    
    // Support all known structures: .phases, .upcoming, .tasks, and .today.tasks
    const hasData = dailyTimeline && (
      (dailyTimeline.phases && dailyTimeline.phases.length > 0) || 
      (dailyTimeline.upcoming && dailyTimeline.upcoming.length > 0) ||
      (dailyTimeline.tasks && dailyTimeline.tasks.length > 0) ||
      (dailyTimeline.today && dailyTimeline.today.tasks && dailyTimeline.today.tasks.length > 0)
    );

    if (!hasData || dailyTimeline.status === "generating") {
      return "generating";
    }
    return "ready";
  }, [loadingState.timeline, timelineError, dailyTimeline]);

  const handleRetry = () => {
    fetchTodayTimeline();
    emitAppEvent(APP_EVENTS.APP_INFO, {
      message: t("dashboard.timelineLoading"),
      variant: "info",
    });
  };

  // ========== GUARD CHECKS: After hooks complete ==========

  // 1. PREVIEW MODE: If user is not logged in, show preview/locked features
  if (!isLoggedIn) {
    return (
      <>
        <LoginModal isOpen={loginModalOpen} onClose={() => setLoginModalOpen(false)} />
        
        <div className="space-y-6">
          {/* Location Banner (Preview Mode) */}
          {!locationLoading && (
            <div className="px-6 py-4 md:px-8 md:py-5">
              {detectedLocation.permission_granted ? (
                <div className="flex items-center gap-2 rounded-[16px] bg-green-500/15 border border-green-500/30 px-4 py-3">
                  <MapPin className="h-5 w-5 text-green-500 flex-shrink-0" />
                  <span className="text-sm font-medium text-green-700">
                    {t("mainPage.locationPin", { defaultValue: "PIN" })} {detectedLocation.location_name}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-[16px] bg-yellow-500/15 border border-yellow-500/30 px-4 py-3">
                  <MapPin className="h-5 w-5 text-yellow-600 flex-shrink-0" />
                  <span className="text-sm font-medium text-yellow-700">
                    {t("mainPage.locationPin", { defaultValue: "PIN" })} {t("mainPage.enableLocation", { defaultValue: "Enable Location for Personalized Farming AI" })}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Hero Section - Preview Mode */}
          <section className="agri-hero agri-mesh px-6 py-8 md:px-8 md:py-10 opacity-75">
            <div className="relative grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
              <div>
                <div className="agri-pill border border-white/70 bg-white/78 text-[#55726b]">
                  <Sparkles className="h-3.5 w-3.5" />
                  {t("mainPage.previewMode", { defaultValue: "Preview Mode" })}
                </div>
                <h1 className="mt-5 max-w-4xl text-4xl font-semibold tracking-tight text-[#14312b] md:text-5xl xl:text-6xl">
                  {t("mainPage.previewTitle", { defaultValue: "See What AI Farming Intelligence Looks Like" })}
                </h1>
                <p className="mt-5 max-w-2xl text-lg leading-8 text-[#546c66]">
                  {t("mainPage.previewDescription", { defaultValue: "Experience the power of AI-driven farming. Log in to unlock soil analysis, crop recommendations, and personalized daily timelines." })}
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <ActionButton size="lg" onClick={() => setLoginModalOpen(true)}>
                    <Lock className="h-4 w-4" />
                    {t("mainPage.loginToStart", { defaultValue: "Login to Start" })}
                    <ArrowRight className="h-4 w-4" />
                  </ActionButton>
                  <ActionButton variant="secondary" size="lg" onClick={loadDemoData}>
                    {t("mainPage.loadDemo", { defaultValue: "Load Demo" })}
                  </ActionButton>
                </div>
              </div>
            </div>
          </section>

          {/* Feature Showcase (Locked) */}
          <section className="px-6 md:px-8">
            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-[28px] border border-white/20 bg-white/5 p-8 backdrop-blur-xl relative overflow-hidden group hover:border-white/30 transition-all">
                <div className="absolute inset-0 bg-gradient-to-br from-[#a8d8c3]/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative z-10">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="rounded-[12px] bg-[#a8d8c3]/20 p-3">
                      <Lock className="h-6 w-6 text-[#a8d8c3]" />
                    </div>
                    <h3 className="text-xl font-bold text-white">{t("mainPage.lockedSoil", { defaultValue: "Soil Analysis" })}</h3>
                  </div>
                  <p className="text-sm text-white/70 mb-4">{t("mainPage.lockedSoilDesc", { defaultValue: "Upload soil reports and get AI-powered analysis with actionable insights." })}</p>
                  <button  onClick={() => setLoginModalOpen(true)} className="text-[#a8d8c3] hover:text-white transition font-semibold text-sm">{t("mainPage.loginToUnlock", { defaultValue: "Login to Unlock ->" })}</button>
                </div>
              </div>

              <div className="rounded-[28px] border border-white/20 bg-white/5 p-8 backdrop-blur-xl relative overflow-hidden group hover:border-white/30 transition-all">
                <div className="absolute inset-0 bg-gradient-to-br from-[#a8d8c3]/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative z-10">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="rounded-[12px] bg-[#a8d8c3]/20 p-3">
                      <Lock className="h-6 w-6 text-[#a8d8c3]" />
                    </div>
                    <h3 className="text-xl font-bold text-white">{t("mainPage.lockedCrops", { defaultValue: "Crop Recommendations" })}</h3>
                  </div>
                  <p className="text-sm text-white/70 mb-4">{t("mainPage.lockedCropsDesc", { defaultValue: "Get personalized crop recommendations based on weather and soil conditions." })}</p>
                  <button onClick={() => setLoginModalOpen(true)} className="text-[#a8d8c3] hover:text-white transition font-semibold text-sm">{t("mainPage.loginToUnlock", { defaultValue: "Login to Unlock ->" })}</button>
                </div>
              </div>

              <div className="rounded-[28px] border border-white/20 bg-white/5 p-8 backdrop-blur-xl relative overflow-hidden group hover:border-white/30 transition-all">
                <div className="absolute inset-0 bg-gradient-to-br from-[#a8d8c3]/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative z-10">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="rounded-[12px] bg-[#a8d8c3]/20 p-3">
                      <Lock className="h-6 w-6 text-[#a8d8c3]" />
                    </div>
                    <h3 className="text-xl font-bold text-white">{t("mainPage.lockedTimeline", { defaultValue: "Daily Timeline" })}</h3>
                  </div>
                  <p className="text-sm text-white/70 mb-4">{t("mainPage.lockedTimelineDesc", { defaultValue: "AI-generated daily tasks tailored to your farm's specific needs." })}</p>
                  <button onClick={() => setLoginModalOpen(true)} className="text-[#a8d8c3] hover:text-white transition font-semibold text-sm">{t("mainPage.loginToUnlock", { defaultValue: "Login to Unlock ->" })}</button>
                </div>
              </div>

              <div className="rounded-[28px] border border-white/20 bg-white/5 p-8 backdrop-blur-xl relative overflow-hidden group hover:border-white/30 transition-all">
                <div className="absolute inset-0 bg-gradient-to-br from-[#a8d8c3]/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative z-10">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="rounded-[12px] bg-[#a8d8c3]/20 p-3">
                      <Lock className="h-6 w-6 text-[#a8d8c3]" />
                    </div>
                    <h3 className="text-xl font-bold text-white">{t("mainPage.lockedDisease", { defaultValue: "Disease Predictor" })}</h3>
                  </div>
                  <p className="text-sm text-white/70 mb-4">{t("mainPage.lockedDiseaseDesc", { defaultValue: "Early detection of crop diseases with AI-powered predictions." })}</p>
                  <button onClick={() => setLoginModalOpen(true)} className="text-[#a8d8c3] hover:text-white transition font-semibold text-sm">{t("mainPage.loginToUnlock", { defaultValue: "Login to Unlock ->" })}</button>
                </div>
              </div>
            </div>
          </section>
        </div>
      </>
    );
  }

  // 2. ACCESS GUARD: If logged in but farmerProfile not yet loaded, keep inline skeleton (no blank page)
  if (!farmerProfile) {
    return (
      <div className="space-y-6">
        <section className="agri-hero px-6 py-8 md:px-8 md:py-10">
            <div className="rounded-[28px] border border-[#e6ece8] bg-white/80 p-6">
              <p className="text-sm text-[#58706a]">{t("mainPage.aiThinking", { defaultValue: "AI is thinking..." })}</p>
              {!bootstrapped ? <p className="mt-2 text-xs text-[#6b837d]">{t("mainPage.initializingModules", { defaultValue: "Initializing Farm OS modules..." })}</p> : null}
              <div className="mt-4 h-4 w-1/2 rounded bg-[#e9efeb] animate-pulse" />
              <div className="mt-3 h-4 w-3/4 rounded bg-[#e9efeb] animate-pulse" />
            </div>
        </section>
      </div>
    );
  }

  // ========== NOW SAFE: All data is available ==========

  // Helper to handle locked feature clicks (for logged-in users navigating to features)
  const handleLockedFeatureClick = (route) => {
    if (!isLoggedIn) {
      setLoginModalOpen(true);
    } else {
      navigate(route);
    }
  };

  return (
    <div className="space-y-6">
      <style>{`
        @keyframes irrigationPopupIn {
          0% { opacity: 0; transform: translateY(-10px) translateX(14px); }
          100% { opacity: 1; transform: translateY(0) translateX(0); }
        }
      `}</style>
      {showIrrigationAlert && irrigationAlert ? (
        <div className="pointer-events-none fixed right-4 top-4 z-50 w-[min(92vw,420px)]">
          <div
            className="pointer-events-auto rounded-2xl border border-white/45 bg-gradient-to-br from-[#dff0ffcc] via-[#e7f6eecc] to-[#d7efe3cc] p-4 shadow-[0_16px_40px_rgba(20,49,43,0.2)] backdrop-blur-md"
            style={{ animation: "irrigationPopupIn 420ms ease-out both" }}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#14312b]">{t("mainPage.smartIrrigationAlert", { defaultValue: "Smart Irrigation Alert" })}</p>
                <p className="mt-1 text-sm text-[#2a4d44]">{irrigationAlert.message}</p>
                <p className="mt-2 text-xs text-[#496961]">{irrigationAlert.subtext}</p>
              </div>
              <CloudSun className="h-5 w-5 text-[#2f6987]" />
            </div>
            <div className="mt-3 flex justify-end gap-2">
              <button
                className="rounded-full bg-white/80 px-3 py-1.5 text-xs font-semibold text-[#2f4d45] hover:bg-white"
                onClick={() => {
                  emitAppEvent(APP_EVENTS.APP_INFO, {
                    message: `Forecast: rain ${weatherStats.next24RainProbability ?? weatherStats.rainProbability ?? 0}% in next 24h.`,
                    variant: "info",
                  });
                  setShowIrrigationAlert(false);
                }}
              >
                {t("mainPage.viewForecast", { defaultValue: "View Forecast" })}
              </button>
            </div>
          </div>
        </div>
      ) : null}
      <section className="relative overflow-hidden rounded-[40px] border border-[#17312b14] shadow-[0_30px_90px_rgba(18,48,41,0.2)]">
        <video
          className="h-[50vh] w-full object-cover"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          disablePictureInPicture
          poster="https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&q=80&w=1600"
        >
          <source src={heroVideoSrc} type="video/mp4" />
        </video>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/45 via-black/32 to-black/52" />
        <div className="absolute inset-0 flex items-end px-6 pb-8 md:px-8 md:pb-10">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight text-white md:text-5xl">{t("mainPage.heroTitle", { defaultValue: "AI-Powered Smart Farming" })}</h2>
            <p className="mt-2 text-sm text-white/85 md:text-lg">{t("mainPage.heroSubtitle", { defaultValue: "Real-time insights. Zero manual effort." })}</p>
          </div>
        </div>
      </section>

      <section className="agri-hero agri-mesh px-6 py-8 md:px-8 md:py-10">
        <div className="relative grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <div>
            <div className="agri-pill border border-white/70 bg-white/78 text-[#55726b]">
              <Sparkles className="h-3.5 w-3.5" />
              AgriSakha AI
            </div>
            <h1 className="mt-5 max-w-4xl text-4xl font-semibold tracking-tight text-[#14312b] md:text-5xl xl:text-6xl">
              {greetingText}
            </h1>
            <div className="mt-3 flex items-center gap-2">
              <SpeakButton 
                text={greetingText}
                variant="compact"
              />
            </div>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-[#546c66]">
              {t("dashboard.farmBriefing")}
            </p>
            <p className="mt-2 text-sm font-medium text-[#4f6f67]">{t("mainPage.location", { defaultValue: "Location" })}: {locationText}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <ActionButton size="lg" onClick={() => handleLockedFeatureClick("/soil-analysis")}>
                {t("dashboard.runSoil")}
                <ArrowRight className="h-4 w-4" />
              </ActionButton>
              <ActionButton variant="secondary" size="lg" onClick={() => handleLockedFeatureClick("/timeline")}>
                {t("dashboard.openTimeline")}
              </ActionButton>
            </div>
            {localizedRecommendations.length > 0 && (
              <div className="mt-8 grid gap-3 md:grid-cols-3">
                {localizedRecommendations.map((item) => (
                  <AICard key={item.title} className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <StatusIndicatorBadge tone={item.tone}>{item.title}</StatusIndicatorBadge>
                      <SpeakButton 
                        text={`${item.title}. ${item.detail}`}
                        variant="icon"
                      />
                    </div>
                    <p className="mt-3 text-sm leading-7 text-[#57706a]">{item.detail}</p>
                  </AICard>
                ))}
              </div>
            )}
          </div>

          <AICard className="p-6" accent="blue">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-3xl font-semibold tracking-tight text-[#14312b]">
                   {t("dashboard.greetingTitle")}
                </h2>
              </div>
              <div className="flex h-14 w-14 items-center justify-center gap-2 rounded-[22px] bg-[#e8f5ed]">
                <div className="agri-wave flex items-center justify-center text-[#1f7a63]">
                  <BrainCircuit className="h-7 w-7" />
                </div>
              </div>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-[24px] bg-[#f7faf8] p-4">
                <p className="text-sm font-semibold text-[#14312b]">{t("dashboard.primaryFocus")}</p>
                <p className="mt-2 text-sm leading-7 text-[#59726c]">{t("dashboard.focusDesc")}</p>
                <div className="mt-3">
                  <SpeakButton 
                    text={t("dashboard.focusDesc")}
                    variant="compact"
                  />
                </div>
              </div>
              <div className="rounded-[24px] bg-[#143d35] p-4 text-white">
                <p className="text-sm font-semibold text-white/72">{t("dashboard.voiceShortcut")}</p>
                <button onClick={() => handleLockedFeatureClick("/assistant")} className="mt-3 flex w-full items-center justify-between rounded-[20px] bg-white/10 px-4 py-3 text-left transition hover:bg-white/14">
                  <span className="font-semibold">{t("dashboard.askVoiceAI")}</span>
                  <Mic className="h-4 w-4" />
                </button>
              </div>
            </div>
          </AICard>
        </div>
      </section>

      <section className="agri-grid xl:grid-cols-4">
        <InsightWidget
          icon={<CloudSun className="h-6 w-6" />}
          eyebrow={t("dashboard.weatherEyebrow")}
          title={t("dashboard.weatherTitle")}
          description={weatherDescription}
          value={currentWeatherValue}
          tone="blue"
        />
        <InsightWidget
          icon={<ShieldCheck className="h-6 w-6" />}
          eyebrow={t("dashboard.healthEyebrow")}
          title={t("dashboard.healthTitle")}
          description={t("dashboard.healthDesc")}
          value={`${dynamicHealthScore}%`}
        />
        <InsightWidget
          icon={<CalendarCheck2 className="h-6 w-6" />}
          eyebrow={t("dashboard.tasksEyebrow")}
          title={t("dashboard.tasksTitle", { count: localizedTasks.length })}
          description={localizedTasks.map((task) => task.workflowStatus).join(" • ")}
          value={String(localizedTasks.length)}
          tone="amber"
        />
        <AICard className="p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-[18px] bg-[#e8f5ed] text-[#1f7a63]">
              <Tractor className="h-6 w-6" />
            </div>
            <div className="text-right text-2xl font-semibold tracking-tight text-[#14312b]">4</div>
          </div>
          <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#69847c]">
            {t("dashboard.actionsEyebrow")}
          </p>
          <h3 className="mt-2 text-xl font-semibold tracking-tight text-[#14312b]">{t("dashboard.actionsTitle")}</h3>
          <p className="mt-3 text-sm leading-7 text-[#566e68]">{t("dashboard.actionsDesc")}</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <ActionButton size="sm" onClick={() => handleLockedFeatureClick("/soil-analysis")} className="w-full">{t("mainPage.quickSoilAnalysis", { defaultValue: "Soil Analysis" })}</ActionButton>
            <ActionButton size="sm" variant="secondary" onClick={() => handleLockedFeatureClick("/disease")} className="w-full">{t("mainPage.quickDiseaseScan", { defaultValue: "Disease Scan" })}</ActionButton>
            <ActionButton size="sm" variant="secondary" onClick={() => handleLockedFeatureClick("/assistant")} className="w-full">{t("mainPage.quickAiChatbot", { defaultValue: "AI Chatbot" })}</ActionButton>
            <ActionButton size="sm" variant="ghost" onClick={() => handleLockedFeatureClick("/assistant")} className="w-full">{t("mainPage.quickVoiceAssistant", { defaultValue: "Voice Assistant" })}</ActionButton>
          </div>
        </AICard>
      </section>

      {/* LoginModal for on-demand authentication */}
      <LoginModal isOpen={loginModalOpen} onClose={() => setLoginModalOpen(false)} />
    </div>
  );
}

