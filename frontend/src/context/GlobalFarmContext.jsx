import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useUser } from "./UserContext.jsx";
import { useVoice } from "../lib/VoiceContext.jsx";
import { aiOrchestrator } from "../services/aiOrchestrator.js";
import { APP_EVENTS, emitAppEvent, FARM_EVENTS, emitEvent } from "../utils/appEvents.js";

const GlobalFarmContext = createContext(null);

function initialState() {
  return {
    user: null,
    location: null,
    crop: null,
    soilData: null,
    timeline: null,
    diseaseData: null,
    weather: null,
    cksScore: null,
    alerts: [],
    aiConversation: [],
    aiSession: null,
    dashboardIntelligence: null,
    voiceActive: false,
    bootstrapped: false,
  };
}

export function GlobalFarmProvider({ children }) {
  const { user, farmerProfile, detectedLocation, dailyTimeline, fetchTodayTimeline } = useUser();
  const { voiceEnabled } = useVoice();
  const [state, setState] = useState(initialState);

  useEffect(() => {
    setState((prev) => ({
      ...prev,
      user: user || farmerProfile || prev.user,
      location: detectedLocation || prev.location,
      timeline: dailyTimeline || prev.timeline,
      voiceActive: Boolean(voiceEnabled),
    }));
  }, [user, farmerProfile, detectedLocation, dailyTimeline, voiceEnabled]);

  const pushAlert = (alert) => {
    setState((prev) => ({
      ...prev,
      alerts: [alert, ...prev.alerts].slice(0, 30),
    }));
  };

  const actions = useMemo(
    () => ({
      setCrop: (crop) => setState((prev) => ({ ...prev, crop })),
      setSoilData: (soilData) => setState((prev) => ({ ...prev, soilData })),
      setTimeline: (timeline) => setState((prev) => ({ ...prev, timeline })),
      setDiseaseData: (diseaseData) => setState((prev) => ({ ...prev, diseaseData })),
      setWeather: (weather) => setState((prev) => ({ ...prev, weather })),
      setCksScore: (cksScore) => setState((prev) => ({ ...prev, cksScore })),
      addConversation: (role, text) =>
        setState((prev) => ({
          ...prev,
          aiConversation: [...prev.aiConversation, { role, text, at: new Date().toISOString() }].slice(-80),
        })),
      addAlert: (message, variant = "info", source = "system") => {
        const alert = { id: `${Date.now()}-${Math.random().toString(16).slice(2)}`, message, variant, source, at: new Date().toISOString() };
        pushAlert(alert);
        emitAppEvent(APP_EVENTS.APP_INFO, { message, variant });
      },
      loadDemoData: () => {
        const demo = {
          user: { id: "demo_farmer_01", name: "Demo Farmer" },
          location: { location_name: "Thanjavur, Tamil Nadu", latitude: 10.78, longitude: 79.13, permission_granted: true },
          crop: "Paddy",
          soilData: { ph: "6.8", npk: "Balanced", moisture: "Moderate", recommendation: "Apply compost + split NPK" },
          timeline: {
            date: new Date().toISOString().split("T")[0],
            tasks: [
              { title: "Nursery moisture check", priority: "high", completed: false },
              { title: "Disease scout in low patch", priority: "medium", completed: false },
              { title: "Evening irrigation optimization", priority: "medium", completed: false },
            ],
          },
          diseaseData: { healthStatus: "Unhealthy", disease: "Leaf blast (suspected)", severity: "Medium", immediateAction: "Spray advised treatment today." },
          weather: { weatherSummary: "Partly cloudy, humidity 72%, low rain chance.", irrigationAdvice: "Irrigate in the morning only.", alertLevel: 52 },
          cksScore: { score: 84, yearlyRevenue: 184000, carbonSaved: 16, estimatedCredits: 34 },
          alerts: [
            { message: "Demo weather alert: monitor humidity-sensitive zones.", variant: "warning" },
            { message: "Demo timeline loaded for judge walkthrough.", variant: "success" },
          ],
          aiConversation: [
            { role: "assistant", text: "Demo session ready. Ask me for farm summary.", at: new Date().toISOString() },
          ],
        };

        setState((prev) => ({
          ...prev,
          ...demo,
          voiceActive: Boolean(voiceEnabled),
          bootstrapped: true,
        }));

        emitAppEvent(APP_EVENTS.APP_SUCCESS, {
          message: "Demo mode loaded offline with full farm lifecycle data.",
          variant: "success",
        });
      },
      bootstrapFarmOS: async () => {
        const context = {
          location: detectedLocation,
          crop: state.crop,
        };
        if (typeof window !== "undefined" && window.speechSynthesis) {
          window.speechSynthesis.getVoices();
        }
        const aiSession = await aiOrchestrator.initSession(context);
        const preload = await aiOrchestrator.bootstrapFarmOS(context);
        setState((prev) => ({
          ...prev,
          aiSession,
          weather: preload.weather || prev.weather,
          cksScore: preload.cks || prev.cksScore,
          dashboardIntelligence: preload,
          voiceActive: Boolean(voiceEnabled),
          bootstrapped: true,
        }));

        if (farmerProfile?.id && !dailyTimeline) {
          fetchTodayTimeline();
        }

        emitAppEvent(APP_EVENTS.APP_INFO, {
          message: "Farm OS initialized with weather, AI session, and dashboard intelligence.",
          variant: "info",
        });
        emitEvent(FARM_EVENTS.DASHBOARD_REFRESH, { reason: "bootstrap" });
      },
    }),
    [dailyTimeline, detectedLocation, farmerProfile?.id, fetchTodayTimeline, state.crop, voiceEnabled],
  );

  useEffect(() => {
    const alertEntries = (state.alerts || []).slice(0, 5);
    if (!alertEntries.length) return;
    const latest = alertEntries[0];
    emitEvent(FARM_EVENTS.DASHBOARD_REFRESH, { latestAlert: latest.message });
  }, [state.alerts]);

  const value = useMemo(() => ({ ...state, ...actions }), [actions, state]);

  return <GlobalFarmContext.Provider value={value}>{children}</GlobalFarmContext.Provider>;
}

export function useGlobalFarm() {
  const ctx = useContext(GlobalFarmContext);
  if (!ctx) throw new Error("useGlobalFarm must be used within GlobalFarmProvider");
  return ctx;
}
