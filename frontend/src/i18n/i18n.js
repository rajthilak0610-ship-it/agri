import i18n from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { initReactI18next } from "react-i18next";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES, toSupportedLanguage, translations } from "./translations.js";

export const LANG_KEY = "app_lang";

function readNested(obj, key) {
  return String(key || "")
    .split(".")
    .filter(Boolean)
    .reduce((acc, part) => (acc && typeof acc === "object" ? acc[part] : undefined), obj);
}

function deepMerge(base, override) {
  const output = { ...base };
  Object.entries(override || {}).forEach(([key, value]) => {
    const baseValue = output[key];
    if (
      value &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      baseValue &&
      typeof baseValue === "object" &&
      !Array.isArray(baseValue)
    ) {
      output[key] = deepMerge(baseValue, value);
    } else {
      output[key] = value;
    }
  });
  return output;
}

function resolveLanguage(lang) {
  const preferred = toSupportedLanguage(lang);
  return translations[preferred] ? preferred : DEFAULT_LANGUAGE;
}

export function getLang() {
  const detected =
    i18n.resolvedLanguage ||
    localStorage.getItem(LANG_KEY) ||
    localStorage.getItem("preferredLanguage") ||
    localStorage.getItem("lang") ||
    localStorage.getItem("farmLang");
  return resolveLanguage(detected || DEFAULT_LANGUAGE);
}

export function translate(key, lang = getLang()) {
  const safeLang = resolveLanguage(lang);
  const langText = readNested(translations[safeLang], key);
  const englishText = readNested(translations.en, key);
  return langText || englishText || key;
}

export function applyTranslations(lang = getLang()) {
  const safeLang = resolveLanguage(lang);
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.dataset.i18n;
    const nextText = translate(key, safeLang);
    if (el.textContent !== nextText) {
      el.textContent = nextText;
    }
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const key = el.dataset.i18nPlaceholder;
    const nextText = translate(key, safeLang);
    if (el.placeholder !== nextText) {
      el.placeholder = nextText;
    }
  });
  document.querySelectorAll("[data-i18n-title]").forEach((el) => {
    const key = el.dataset.i18nTitle;
    const nextText = translate(key, safeLang);
    if (el.title !== nextText) {
      el.title = nextText;
    }
  });
}

function persistLanguage(lang) {
  const safeLang = resolveLanguage(lang);
  localStorage.setItem(LANG_KEY, safeLang);
  localStorage.setItem("preferredLanguage", safeLang);
  localStorage.setItem("lang", safeLang);
  localStorage.setItem("farmLang", safeLang);
  document.documentElement.lang = safeLang;
  return safeLang;
}

export function setLang(lang) {
  const safeLang = persistLanguage(lang);
  if (i18n.language !== safeLang) {
    i18n.changeLanguage(safeLang);
  }
  applyTranslations(safeLang);
  return safeLang;
}

export const setLanguage = setLang;
export const getLanguage = getLang;

export const i18nReady = i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    fallbackLng: DEFAULT_LANGUAGE,
    lng: getLang(),
    debug: false,
    supportedLngs: SUPPORTED_LANGUAGES,
    resources: {
      en: { translation: deepMerge({}, translations.en) },
      ta: { translation: deepMerge(translations.en, translations.ta) },
      hi: { translation: deepMerge(translations.en, translations.hi) },
      ml: { translation: deepMerge(translations.en, translations.ml) },
    },
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ["localStorage", "htmlTag", "navigator"],
      lookupLocalStorage: LANG_KEY,
      caches: ["localStorage"],
    },
    react: {
      useSuspense: false,
    },
    returnNull: false,
    returnEmptyString: false,
    parseMissingKeyHandler: (key) => translate(key, DEFAULT_LANGUAGE),
  })
  .then(() => {
    const safeLang = persistLanguage(getLang());
    applyTranslations(safeLang);
  });

i18n.on("languageChanged", (lang) => {
  const safeLang = persistLanguage(lang);
  applyTranslations(safeLang);
});

if (typeof window !== "undefined") {
  window.addEventListener("DOMContentLoaded", () => {
    applyTranslations(getLang());
  });
}

export default i18n;
