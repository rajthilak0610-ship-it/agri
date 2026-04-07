import React, { useEffect, useMemo, useState } from "react";
import { APP_EVENTS, onAppEvent } from "../utils/appEvents";
import { speakMessage } from "../utils/voiceAlert";

const AUTO_CLOSE_MS = 5000;

function toneClass(variant) {
  const map = {
    success: "border-green-200 bg-green-50 text-green-800",
    warning: "border-yellow-200 bg-yellow-50 text-yellow-800",
    error: "border-red-200 bg-red-50 text-red-800",
    info: "border-blue-200 bg-blue-50 text-blue-800",
  };
  return map[variant] || map.info;
}

function normalizeEvent(type, detail = {}) {
  const fallbackByEvent = {
    [APP_EVENTS.APP_WARNING]: { variant: "warning" },
    [APP_EVENTS.AI_RESPONSE]: { variant: "info" },
    [APP_EVENTS.TIMELINE_READY]: { variant: "success" },
    [APP_EVENTS.DISEASE_FOUND]: { variant: "warning" },
    [APP_EVENTS.DISEASE_DETECTED]: { variant: "warning" },
    [APP_EVENTS.WEATHER_ALERT]: { variant: "warning" },
    [APP_EVENTS.TIMELINE_UPDATED]: { variant: "success" },
    [APP_EVENTS.APP_SUCCESS]: { variant: "success" },
    [APP_EVENTS.APP_INFO]: { variant: "info" },
  };
  return {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    message: detail.message || "Update received.",
    variant: detail.variant || fallbackByEvent[type]?.variant || "info",
    silent: Boolean(detail.silent),
  };
}

export default function GlobalNotifier() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    const add = (type) => (detail) => {
      const notif = normalizeEvent(type, detail);
      setItems((prev) => [notif, ...prev].slice(0, 6));
      if (!notif.silent) speakMessage(notif.message, detail?.lang);
      setTimeout(() => {
        setItems((prev) => prev.filter((item) => item.id !== notif.id));
      }, AUTO_CLOSE_MS);
    };

    const unsubs = [
      onAppEvent(APP_EVENTS.APP_WARNING, add(APP_EVENTS.APP_WARNING)),
      onAppEvent(APP_EVENTS.AI_RESPONSE, add(APP_EVENTS.AI_RESPONSE)),
      onAppEvent(APP_EVENTS.TIMELINE_READY, add(APP_EVENTS.TIMELINE_READY)),
      onAppEvent(APP_EVENTS.DISEASE_FOUND, add(APP_EVENTS.DISEASE_FOUND)),
      onAppEvent(APP_EVENTS.DISEASE_DETECTED, add(APP_EVENTS.DISEASE_DETECTED)),
      onAppEvent(APP_EVENTS.WEATHER_ALERT, add(APP_EVENTS.WEATHER_ALERT)),
      onAppEvent(APP_EVENTS.TIMELINE_UPDATED, add(APP_EVENTS.TIMELINE_UPDATED)),
      onAppEvent(APP_EVENTS.APP_SUCCESS, add(APP_EVENTS.APP_SUCCESS)),
      onAppEvent(APP_EVENTS.APP_INFO, add(APP_EVENTS.APP_INFO)),
    ];

    return () => unsubs.forEach((off) => off());
  }, []);

  const list = useMemo(() => items.slice(0, 4), [items]);

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[100] flex w-[min(92vw,380px)] flex-col gap-2">
      {list.map((item) => (
        <div
          key={item.id}
          className={`pointer-events-auto rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${toneClass(item.variant)}`}
          role="status"
          aria-live="polite"
        >
          {item.message}
        </div>
      ))}
    </div>
  );
}
