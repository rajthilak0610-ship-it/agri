import enLocale from "./locales/en/translation.json";
import taLocale from "./locales/ta/translation.json";
import hiLocale from "./locales/hi/translation.json";
import mlLocale from "./locales/ml/translation.json";

export const SUPPORTED_LANGUAGES = ["en", "ta", "ml", "hi"];
export const DEFAULT_LANGUAGE = "en";

export function toSupportedLanguage(lang) {
  const normalized = String(lang || "").toLowerCase().trim();
  return SUPPORTED_LANGUAGES.includes(normalized) ? normalized : DEFAULT_LANGUAGE;
}

function looksLikeMojibake(value) {
  // Common mojibake markers when UTF-8 bytes are decoded as latin1/cp1252.
  return /[\u00C2\u00C3\u00D0\u00D1\u00E0]/.test(value);
}

function decodeMojibakeUtf8(value) {
  const bytes = new Uint8Array(Array.from(value).map((char) => char.charCodeAt(0) & 0xff));
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return value;
  }
}

function normalizeLocaleText(input) {
  if (typeof input === "string") {
    return looksLikeMojibake(input) ? decodeMojibakeUtf8(input) : input;
  }
  if (Array.isArray(input)) {
    return input.map((item) => normalizeLocaleText(item));
  }
  if (input && typeof input === "object") {
    return Object.fromEntries(
      Object.entries(input).map(([key, value]) => [key, normalizeLocaleText(value)]),
    );
  }
  return input;
}

export const translations = {
  en: normalizeLocaleText(enLocale),
  ta: normalizeLocaleText(taLocale),
  ml: normalizeLocaleText(mlLocale),
  hi: normalizeLocaleText(hiLocale),
};
