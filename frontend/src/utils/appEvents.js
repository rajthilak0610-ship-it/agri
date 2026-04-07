export const APP_EVENTS = {
  APP_WARNING: "APP_WARNING",
  AI_RESPONSE: "AI_RESPONSE",
  TIMELINE_READY: "TIMELINE_READY",
  DISEASE_FOUND: "DISEASE_FOUND",
  WEATHER_ALERT: "WEATHER_ALERT",
  APP_SUCCESS: "APP_SUCCESS",
  APP_INFO: "APP_INFO",
  DISEASE_DETECTED: "DISEASE_DETECTED",
  TIMELINE_UPDATED: "TIMELINE_UPDATED",
  DASHBOARD_REFRESH: "DASHBOARD_REFRESH",
};

const bus = new EventTarget();

export function emitAppEvent(type, payload = {}) {
  bus.dispatchEvent(new CustomEvent(type, { detail: payload }));
}

export function onAppEvent(type, handler) {
  const listener = (event) => handler(event.detail || {});
  bus.addEventListener(type, listener);
  return () => bus.removeEventListener(type, listener);
}

export function notify(message, variant = "info", meta = {}) {
  emitAppEvent(APP_EVENTS.APP_INFO, { message, variant, ...meta });
}

export function showNotification(message, variant = "info", meta = {}) {
  notify(message, variant, meta);
}

export const FARM_EVENTS = {
  DISEASE_DETECTED: APP_EVENTS.DISEASE_DETECTED,
  WEATHER_ALERT: APP_EVENTS.WEATHER_ALERT,
  TIMELINE_UPDATED: APP_EVENTS.TIMELINE_UPDATED,
  DASHBOARD_REFRESH: APP_EVENTS.DASHBOARD_REFRESH,
};

export function emitEvent(type, payload = {}) {
  emitAppEvent(type, payload);
}

export function onFarmEvent(type, handler) {
  return onAppEvent(type, handler);
}
