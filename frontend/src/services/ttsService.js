import { APP_EVENTS, emitAppEvent } from "../utils/appEvents";

const SUPPORTED_LANGS = new Set(["en", "ta", "ml", "hi"]);
const LANG_KEY = "app_lang";

let activeAudio = null;
let activeUrl = null;
let lastWarningAt = 0;

function normalizeLang(lang) {
  const raw = String(
    lang || localStorage.getItem(LANG_KEY) || localStorage.getItem("lang") || "en",
  )
    .toLowerCase()
    .trim();
  return SUPPORTED_LANGS.has(raw) ? raw : "en";
}

function cleanupAudio() {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.src = "";
    activeAudio = null;
  }
  if (activeUrl) {
    URL.revokeObjectURL(activeUrl);
    activeUrl = null;
  }
}

function warnOnce() {
  const now = Date.now();
  if (now - lastWarningAt < 15000) return;
  lastWarningAt = now;
  emitAppEvent(APP_EVENTS.APP_WARNING, {
    message: "Voice service is offline. App will continue without speech.",
    variant: "warning",
    silent: true,
  });
}

export function stopSpeak() {
  cleanupAudio();
}

export async function speak(text, lang) {
  const message = String(text || "").trim();
  if (!message) return false;

  const safeLang = normalizeLang(lang);

  try {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=UTF-8" },
      body: JSON.stringify({ text: message, lang: safeLang }),
    });

    if (!res.ok) throw new Error(`tts_http_${res.status}`);
    const blob = await res.blob();
    if (!blob.size) throw new Error("tts_empty_audio");

    cleanupAudio();
    activeUrl = URL.createObjectURL(blob);
    activeAudio = new Audio(activeUrl);

    await new Promise((resolve, reject) => {
      if (!activeAudio) return resolve();
      activeAudio.onended = resolve;
      activeAudio.onerror = reject;
      activeAudio.play().catch(reject);
    });

    cleanupAudio();
    return true;
  } catch (_err) {
    warnOnce();
    cleanupAudio();
    return false;
  }
}

