import { useEffect } from "react";
import { useVoice } from "../../lib/VoiceContext.jsx";
import { APP_EVENTS, FARM_EVENTS, onAppEvent, onFarmEvent } from "../../utils/appEvents.js";
import { useGlobalFarm } from "../../context/GlobalFarmContext.jsx";

export default function FarmEventManager() {
  const { speak, voiceEnabled } = useVoice();
  const { addAlert } = useGlobalFarm();

  useEffect(() => {
    const speakIfEnabled = (text) => {
      if (!voiceEnabled || !text) return;
      speak(text);
    };

    const unsubs = [
      onFarmEvent(FARM_EVENTS.DISEASE_DETECTED, (detail) => {
        const msg = detail?.message || "Disease alert detected. Please review treatment guidance.";
        addAlert(msg, "warning", "disease");
        speakIfEnabled(`Warning: ${msg}`);
      }),
      onFarmEvent(FARM_EVENTS.WEATHER_ALERT, (detail) => {
        const msg = detail?.message || "Weather alert received. Check irrigation and field safety.";
        addAlert(msg, "warning", "weather");
        speakIfEnabled(`Weather warning. ${msg}`);
      }),
      onFarmEvent(FARM_EVENTS.TIMELINE_UPDATED, (detail) => {
        const msg = detail?.message || "Timeline updated with new farm actions.";
        addAlert(msg, "info", "timeline");
        speakIfEnabled(`Timeline update. ${msg}`);
      }),
      onAppEvent(APP_EVENTS.DISEASE_FOUND, (detail) => {
        const msg = detail?.message || "Disease scan update available.";
        addAlert(msg, detail?.variant || "warning", "disease");
      }),
      onAppEvent(APP_EVENTS.WEATHER_ALERT, (detail) => {
        const msg = detail?.message || "Weather update available.";
        addAlert(msg, detail?.variant || "warning", "weather");
      }),
      onAppEvent(APP_EVENTS.TIMELINE_READY, (detail) => {
        const msg = detail?.message || "Timeline is ready.";
        addAlert(msg, "success", "timeline");
      }),
    ];

    return () => unsubs.forEach((off) => off());
  }, [addAlert, speak, voiceEnabled]);

  return null;
}

