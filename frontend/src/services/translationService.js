import { API_BASE } from "../lib/api.js";
import { toSupportedLanguage } from "../i18n/translations.js";

const cache = new Map();

function keyOf(text, targetLang, sourceLang) {
  return `${sourceLang}->${targetLang}::${text}`;
}

export async function translateText(text, targetLang, sourceLang = "en") {
  const input = String(text || "");
  const target = toSupportedLanguage(targetLang || localStorage.getItem("app_lang") || "en");
  const source = toSupportedLanguage(sourceLang || "en");
  if (!input.trim() || target === source) return input;

  const key = keyOf(input, target, source);
  if (cache.has(key)) return cache.get(key);

  const requestBody = {
    text: input,
    targetLang: target,
    sourceLang: source,
  };

  const urls = [`${API_BASE}/api/translate`, "/api/translate"];
  for (const url of urls) {
    try {
      // eslint-disable-next-line no-await-in-loop
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      });
      if (!response.ok) continue;
      // eslint-disable-next-line no-await-in-loop
      const data = await response.json();
      const translated = String(data?.translatedText || input);
      cache.set(key, translated);
      return translated;
    } catch (_error) {
      // try next URL candidate
    }
  }

  return input;
}

