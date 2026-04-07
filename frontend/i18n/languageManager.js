const SUPPORTED = ["en", "ta", "ml", "hi"];
const DEFAULT_LANG = "en";
const CACHE_KEY = "dictionary";
const LANG_KEY = "lang";
const APP_LANG_KEY = "app_lang";

let currentLang = localStorage.getItem(LANG_KEY) || localStorage.getItem(APP_LANG_KEY) || DEFAULT_LANG;
let dictionary = {};

function safeLang(input) {
  const value = String(input || "").toLowerCase().trim();
  return SUPPORTED.includes(value) ? value : DEFAULT_LANG;
}

export function t(key) {
  return dictionary[key] || key;
}

export function applyTranslations() {
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const nextText = t(el.dataset.i18n);
    if (el.textContent !== nextText) el.textContent = nextText;
  });

  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const nextText = t(el.dataset.i18nPlaceholder);
    if (el.placeholder !== nextText) el.placeholder = nextText;
  });
}

function saveDictionary(lang, data) {
  const payload = { lang, data, ts: Date.now() };
  localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
}

function readCachedDictionary(lang) {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.lang !== lang || !parsed?.data || typeof parsed.data !== "object") return null;
    return parsed.data;
  } catch {
    return null;
  }
}

async function fetchDictionary(lang) {
  const response = await fetch(`/i18n/${lang}.json`);
  if (!response.ok) throw new Error(`dictionary_${lang}_http_${response.status}`);
  return response.json();
}

export async function loadLanguage(lang) {
  const nextLang = safeLang(lang);
  const cached = readCachedDictionary(nextLang);
  if (cached) {
    dictionary = cached;
    currentLang = nextLang;
    localStorage.setItem(LANG_KEY, nextLang);
    localStorage.setItem(APP_LANG_KEY, nextLang);
    applyTranslations();
    return nextLang;
  }

  try {
    const data = await fetchDictionary(nextLang);
    dictionary = data || {};
    currentLang = nextLang;
    localStorage.setItem(LANG_KEY, nextLang);
    localStorage.setItem(APP_LANG_KEY, nextLang);
    saveDictionary(nextLang, dictionary);
    applyTranslations();
    return nextLang;
  } catch {
    if (nextLang !== DEFAULT_LANG) return loadLanguage(DEFAULT_LANG);
    dictionary = {};
    currentLang = DEFAULT_LANG;
    applyTranslations();
    return DEFAULT_LANG;
  }
}

export function getCurrentLanguage() {
  return safeLang(currentLang);
}
