import { toSupportedLanguage } from "../i18n/translations";

const ENV_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
const BASE_CANDIDATES = [
  "/api",
  ENV_BASE ? `${ENV_BASE}/api` : "",
].filter(Boolean);
const REQUEST_TIMEOUT_MS = 12000;
let preferredBase = BASE_CANDIDATES[0] || "";

const SESSION_KEY = "agri_session_id";

function createSessionId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `session-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function getSessionId() {
  let id = localStorage.getItem(SESSION_KEY);
  if (!id) {
    id = createSessionId();
    localStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

function getLang(lang) {
  return toSupportedLanguage(lang || localStorage.getItem("app_lang") || "en");
}

async function requestWithFallback(path, options) {
  const candidates = [preferredBase, ...BASE_CANDIDATES].filter(Boolean).filter((value, index, arr) => arr.indexOf(value) === index);
  let lastError = null;
  for (const base of candidates) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      // eslint-disable-next-line no-await-in-loop
      const res = await fetch(`${base}${path}`, { ...options, signal: controller.signal });
      if (res.ok) {
        preferredBase = base;
        // eslint-disable-next-line no-await-in-loop
        return await res.json();
      }
      // eslint-disable-next-line no-await-in-loop
      const errData = await res.json().catch(() => ({}));
      lastError = new Error(errData?.error || errData?.message || `HTTP_${res.status}`);
    } catch (error) {
      lastError = error;
    } finally {
      clearTimeout(timeoutId);
    }
  }
  throw lastError || new Error("backend_unreachable");
}

export async function callUnifiedAI(moduleName, payload = {}, lang) {
  const body = {
    module: moduleName,
    payload,
    sessionId: getSessionId(),
    lang: getLang(lang),
  };

  return requestWithFallback("/ai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function callDiseaseAI(file, lang) {
  const form = new FormData();
  form.append("image", file);
  form.append("sessionId", getSessionId());
  form.append("lang", getLang(lang));

  return requestWithFallback("/ai/disease", {
    method: "POST",
    body: form,
  });
}

export async function fetchWeather(location) {
  const query = new URLSearchParams({ location: location || "Kerala" });
  return requestWithFallback(`/weather?${query.toString()}`, { method: "GET" });
}
