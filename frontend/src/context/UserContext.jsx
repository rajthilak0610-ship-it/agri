import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import { getFullLocation } from "../lib/geolocation.js";
import { APP_EVENTS, emitAppEvent } from "../utils/appEvents.js";
import { toSupportedLanguage } from "../i18n/translations.js";
import { getLang, setLang as setI18nLang } from "../i18n/i18n.js";

const UserContext = createContext();

const ENV_API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
const ENV_TIMELINE_BASE = (import.meta.env.VITE_TIMELINE_URL || "").replace(/\/+$/, "");
const API_BASE_CANDIDATES = [
  "/api",
  ENV_API_BASE,
].filter(Boolean);
const TIMELINE_BASE_CANDIDATES = [
  ENV_TIMELINE_BASE,
  ...API_BASE_CANDIDATES,
].filter(Boolean);

const REQUEST_TIMEOUT_MS = 1800;

function fetchWithTimeout(url, options = {}, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...options, signal: controller.signal }).finally(() => clearTimeout(timeoutId));
}

async function fetchWithBaseFallback(path, options = {}, baseCandidates = API_BASE_CANDIDATES) {
  let lastError = null;
  for (const base of baseCandidates) {
    try {
      // eslint-disable-next-line no-await-in-loop
      const response = await fetchWithTimeout(`${base}${path}`, options);
      if (response.ok) return response;
      if (![404, 502, 503, 504].includes(response.status)) return response;
      lastError = new Error(`backend_status_${response.status}`);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error("Backend not reachable");
}

const MOCK_TIMELINE = {
  weather_summary: "High 32°C, Low 24°C. Humid conditions expected. Plan for early irrigation.",
  tasks: [
    { title: "Smart Irrigation Run", description: "Soil moisture levels at 42%. Run irrigation for 20 mins before peak heat.", priority: "high", completed: false },
    { title: "Fertilizer Precision Check", description: "Apply nitrogen-rich fertilizer to the southern field patches.", priority: "medium", completed: false },
    { title: "Health Scan: Leaf Check", description: "Use AI Assistant to scan for potential leaf-rust after humid morning.", priority: "medium", completed: false },
    { title: "Market Review", description: "Check current wholesale price for your active crops.", priority: "low", completed: false }
  ],
  date: new Date().toISOString().split('T')[0],
  status: "ready"
};

export const UserProvider = ({ children }) => {
  const authCheckedRef = useRef(false);
  // Core State
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isSetupCompleted, setIsSetupCompleted] = useState(false);
  const [user, setUser] = useState(null);
  const [farmerProfile, setFarmerProfile] = useState(null);
  const [selectedCrops, setSelectedCrops] = useState([]);
  const [authLoading, setAuthLoading] = useState(true);
  const [credits, setCredits] = useState(0);

  // NEW: Location Detection (Read-only preview mode)
  const [detectedLocation, setDetectedLocation] = useState({
    latitude: null,
    longitude: null,
    location_name: null,
    permission_granted: false,
    error: null,
  });
  const [locationLoading, setLocationLoading] = useState(true);

  // NEW: Application mode state
  const [mode, setMode] = useState("preview"); // "preview" or "active"

  // Preferences
  const [language, setLanguageState] = useState(
    toSupportedLanguage(getLang()),
  );
  const [voiceEnabled, setVoiceEnabled] = useState(true);

  // Loading & Timeline states
  const [loadingState, setLoadingState] = useState({
    global: false,
    timeline: false,
    profile: false,
  });
  const [dailyTimeline, setDailyTimeline] = useState(null);
  const [timelineError, setTimelineError] = useState(null);

  /**
   * Auto-detect location on mount (non-blocking, read-only)
   */
  useEffect(() => {
    const detectLocation = async () => {
      try {
        const location = await getFullLocation();
        setDetectedLocation(location);
      } catch (err) {
        console.error("Location detection error:", err);
      } finally {
        setLocationLoading(false);
      }
    };

    detectLocation();
  }, []);

  useEffect(() => {
    setI18nLang(language);
  }, [language]);

  /**
   * Check Authentication on Mount
   */
  useEffect(() => {
    if (authCheckedRef.current) return;
    authCheckedRef.current = true;

    const checkAuth = async () => {
      const token = localStorage.getItem("agri-token");
      if (!token) {
        const localUserRaw = localStorage.getItem("agri-user");
        if (localUserRaw) {
          try {
            const localUser = JSON.parse(localUserRaw);
            setUser(localUser);
            setFarmerProfile({
              id: localUser.id || `user_${Date.now()}`,
              name: localUser.name || "Farmer",
              farming_experience: localUser.farming_experience || localUser.farmingExperience || "experienced",
              latitude: localUser.latitude || null,
              longitude: localUser.longitude || null,
              location_name: localUser.location_name || localUser.locationName || "Unknown",
            });
            setIsLoggedIn(Boolean(localUser.isAuthenticated));
            setIsSetupCompleted(Boolean(localUser.isAuthenticated));
            setMode(localUser.isAuthenticated ? "active" : "preview");
          } catch (_err) {
            localStorage.removeItem("agri-user");
          }
        }
        setAuthLoading(false);
        return;
      }

      try {
        const resp = await fetchWithBaseFallback("/api/auth/me", {
          headers: { "Authorization": `Bearer ${token}` }
        });
        
        if (resp.ok) {
          const data = await resp.json();
          setUser(data.user);
          setIsLoggedIn(true);
          setIsSetupCompleted(data.user.is_setup_completed);
          
          // CRITICAL FIX: Sync farmerProfile on auth check (fixes blank screen on refresh)
          setFarmerProfile({
            id: data.user.id || `user_${Date.now()}`,
            name: data.user.name || "Farmer",
            farming_experience: data.user.farming_experience || "experienced",
            latitude: data.user.latitude || null,
            longitude: data.user.longitude || null,
            location_name: data.user.location_name || "Unknown",
          });
          
          setMode("active"); // Logged-in users are in active mode
          setLanguageState(toSupportedLanguage(data.user.preferred_lang || "en"));
          setVoiceEnabled(data.user.voice_enabled !== false);
        } else {
          localStorage.removeItem("agri-token");
        }
      } catch (err) {
        console.warn("Auth check skipped (backend not reachable):", err?.message || err);
        const localUserRaw = localStorage.getItem("agri-user");
        if (localUserRaw) {
          try {
            const localUser = JSON.parse(localUserRaw);
            setUser(localUser);
            setIsLoggedIn(Boolean(localUser.isAuthenticated));
            setIsSetupCompleted(Boolean(localUser.isAuthenticated));
            setMode(localUser.isAuthenticated ? "active" : "preview");
            setFarmerProfile({
              id: localUser.id || `user_${Date.now()}`,
              name: localUser.name || "Farmer",
              farming_experience: localUser.farming_experience || localUser.farmingExperience || "experienced",
              latitude: localUser.latitude || null,
              longitude: localUser.longitude || null,
              location_name: localUser.location_name || localUser.locationName || "Unknown",
            });
          } catch {
            localStorage.removeItem("agri-user");
          }
        }
      } finally {
        setAuthLoading(false);
      }
    };

    checkAuth();
  }, []);

  /**
   * INSTANT LOGIN - No OTP required!
   * Simply save user data and enable all features immediately
   * Falls back to localStorage if backend unavailable
   */
  const loginWithName = async (loginData) => {
    setLoadingState(prev => ({ ...prev, global: true }));
    try {
      const userData = {
        id: loginData.id || `user_${Date.now()}`,
        name: loginData.name,
        phone: loginData.phone || "",
        farming_experience: loginData.farmingExperience || "experienced",
        latitude: loginData.latitude,
        longitude: loginData.longitude,
        location_name: loginData.locationName,
        isAuthenticated: true,
        createdAt: new Date().toISOString()
      };

      // Try to create user in backend if available
      let backendSuccess = false;
      try {
        const resp = await fetchWithBaseFallback("/api/auth/create-user", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(userData)
        });

        if (resp.ok) {
          const data = await resp.json();
          // Use backend response if available
          const token = data.token || `token_${Date.now()}`;
          localStorage.setItem("agri-token", token);
          setUser(data.user || userData);
          setIsLoggedIn(true);
          backendSuccess = true;
        }
      } catch (backendErr) {
        console.warn("Backend unavailable, using localStorage:", backendErr.message);
      }

      // If backend failed, use localStorage (hackathon safe)
      if (!backendSuccess) {
        const token = `token_${Date.now()}`;
        localStorage.setItem("agri-token", token);
        localStorage.setItem("agri-user", JSON.stringify(userData));
      }

      // Update all state
      setUser(userData);
      setIsLoggedIn(true);
      setIsSetupCompleted(true);
      setMode("active");
      setLanguageState(toSupportedLanguage(userData.preferred_lang || "en"));
      setVoiceEnabled(true);

      // Mock farmer profile for dashboard
      setFarmerProfile({
        id: `user_${Date.now()}`,
        name: userData.name,
        farming_experience: userData.farming_experience,
        latitude: userData.latitude,
        longitude: userData.longitude,
        location_name: userData.location_name,
      });

      emitAppEvent(APP_EVENTS.APP_SUCCESS, {
        message: `Welcome ${userData.name}. Login successful.`,
        variant: "success",
      });

      return { success: true, user: userData };
    } catch (err) {
      console.error("Login error:", err);
      emitAppEvent(APP_EVENTS.APP_WARNING, {
        message: err.message || "Login failed. Please try again.",
        variant: "error",
      });
      return { success: false, error: err.message || "Login failed" };
    } finally {
      setLoadingState(prev => ({ ...prev, global: false }));
    }
  };

  /**
   * Logout Implementation
   * - Clear auth token
   * - Reset to preview mode
   * - Clear user data
   */
  const logout = () => {
    localStorage.removeItem("agri-token");
    localStorage.removeItem("preferredLanguage");
    localStorage.removeItem("lang");
    localStorage.removeItem("farmLang");
    localStorage.removeItem("agri-user");
    setIsLoggedIn(false);
    setIsSetupCompleted(false);
    setUser(null);
    setFarmerProfile(null);
    setSelectedCrops([]);
    setDailyTimeline(null);
    setCredits(0);
    setMode("preview");
  };

  const awardCredits = (amount) => {
    setCredits((prev) => prev + amount);
    emitAppEvent(APP_EVENTS.APP_SUCCESS, {
      message: `You earned ${amount} credits!`,
      variant: "success",
    });
  };

  const completeSetup = async (setupData) => {
    setLoadingState(prev => ({ ...prev, global: true }));
    try {
      const token = localStorage.getItem("agri-token");
      const resp = await fetchWithBaseFallback("/api/user/setup", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          userId: user.id,
          ...setupData
        })
      });

      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Setup failed");

      setIsSetupCompleted(true);
      return { success: true };
    } catch (err) {
      console.error("Setup service error:", err);
      return { success: false, error: err.message };
    } finally {
      setLoadingState(prev => ({ ...prev, global: false }));
    }
  };

  const fetchTodayTimeline = async () => {
    if (!user || !user.id) return;
    setLoadingState(prev => ({ ...prev, timeline: true }));
    setTimelineError(null);
    try {
      const token = localStorage.getItem("agri-token");
      // Use TIMELINE_API_URL (5001) for advanced AI logic
      const resp = await fetchWithBaseFallback(`/api/timeline/today?farmer_id=${user.id}`, {
        headers: { "Authorization": `Bearer ${token}` }
      }, TIMELINE_BASE_CANDIDATES);
      
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Timeline failed");
      
      // If we got empty tasks, fallback to demo values for UX
      if (!data.tasks || data.tasks.length === 0) {
        console.warn("Backend returned empty tasks, using demo fallback");
        setDailyTimeline(MOCK_TIMELINE);
      } else {
        setDailyTimeline(data);
      }
    } catch (err) {
      console.error("Failed to fetch timeline, using demo values as fallback:", err);
      setDailyTimeline(MOCK_TIMELINE);
      setTimelineError(null); 
    } finally {
      setLoadingState(prev => ({ ...prev, timeline: false }));
    }
  };

  /**
   * PERSIST TASK COMPLETION:
   * Calls the Node.js backend (5001) to update task status
   */
  const toggleTimelineTask = async (taskIndex) => {
    if (!user || !dailyTimeline) return;
    
    // 1. Optimistic Update
    const updatedTasks = [...(dailyTimeline.tasks || dailyTimeline.upcoming || dailyTimeline.phases || dailyTimeline.today?.tasks || [])];
    if (!updatedTasks[taskIndex]) return;
    
    updatedTasks[taskIndex].completed = !updatedTasks[taskIndex].completed;
    setDailyTimeline({ ...dailyTimeline, tasks: updatedTasks });

    // 2. Persist to Backend
    try {
      const token = localStorage.getItem("agri-token");
      await fetchWithBaseFallback("/api/timeline/task", {
        method: "PATCH",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          farmer_id: user.id,
          task_index: taskIndex,
          completed: updatedTasks[taskIndex].completed
        })
      }, TIMELINE_BASE_CANDIDATES);
    } catch (err) {
      console.error("Failed to persist task status:", err);
      // We keep the optimistic state for better UX
    }
  };

  const setLanguage = (lang) => {
    const safeLang = toSupportedLanguage(lang);
    setI18nLang(safeLang);
    setLanguageState(safeLang);
  };

  return (
    <UserContext.Provider
      value={{
        isLoggedIn,
        isSetupCompleted,
        user,
        authLoading,
        loginWithName,
        logout,
        completeSetup,
        detectedLocation,
        locationLoading,
        mode,
        farmerProfile,
        selectedCrops,
        language,
        setLanguage,
        voiceEnabled,
        setVoiceEnabled,
        loadingState,
        dailyTimeline,
        timelineError,
        fetchTodayTimeline,
        toggleTimelineTask,
        credits,
        awardCredits,
      }}
    >
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) throw new Error("useUser must be used within UserProvider");
  return context;
};
