import {
  ALL_SCHEMES,
  CROP_KNOWLEDGE,
  LOCATION_INSIGHTS,
  STATIC_CROP_PRICES,
} from "../data/knowledgeEngineData";

function normalizeKey(value, fallback = "") {
  return String(value || fallback).trim();
}

function guessRegion(regionInput) {
  const raw = normalizeKey(regionInput, "Kerala");
  if (/rajasthan/i.test(raw)) return "Rajasthan";
  if (/kerala/i.test(raw)) return "Kerala";
  return "Kerala";
}

function guessCrop(cropInput) {
  const query = normalizeKey(cropInput, "Paddy");
  const keys = Object.keys(CROP_KNOWLEDGE);
  const exact = keys.find((k) => k.toLowerCase() === query.toLowerCase());
  if (exact) return exact;
  const includes = keys.find((k) => k.toLowerCase().includes(query.toLowerCase()) || query.toLowerCase().includes(k.toLowerCase()));
  return includes || "Paddy";
}

function formatScheme(scheme) {
  return {
    scheme_name: scheme.schemeName,
    purpose: scheme.purpose,
    eligibility: scheme.eligibility,
    benefits: scheme.benefits,
    required_documents: scheme.requiredDocuments,
    steps: scheme.steps,
    link: scheme.link,
  };
}

export function buildKnowledgeResponse({ cropInput, regionInput }) {
  const region = guessRegion(regionInput);
  const crop = guessCrop(cropInput);
  const cropInfo = CROP_KNOWLEDGE[crop];
  const regionInfo = LOCATION_INSIGHTS[region] || LOCATION_INSIGHTS.Kerala;
  const price = STATIC_CROP_PRICES[crop] ?? STATIC_CROP_PRICES[cropInfo.crop] ?? 80;
  const schemes = ALL_SCHEMES.slice(0, 12).map(formatScheme);

  return {
    crop: cropInfo.crop,
    region,
    where_grown: cropInfo.whereGrown,
    climate: cropInfo.climate,
    soil: cropInfo.soil,
    sowing_time: cropInfo.sowingTime,
    harvest_time: cropInfo.harvestTime,
    growth_duration: cropInfo.growthDuration,
    uses: cropInfo.uses,
    water_sources: regionInfo.waterSources,
    location_farming_style: regionInfo.farmingStyle,
    location_water_strategy: regionInfo.waterStrategy,
    advantages: cropInfo.advantages,
    disadvantages: cropInfo.disadvantages,
    schemes,
    price: String(price),
    usage: "10,000+ farmers",
  };
}

export function searchSchemes(term) {
  const q = normalizeKey(term).toLowerCase();
  if (!q) return ALL_SCHEMES;
  return ALL_SCHEMES.filter((s) => {
    const text = [
      s.schemeName,
      s.purpose,
      s.eligibility,
      s.benefits,
      ...(s.steps || []),
    ]
      .join(" ")
      .toLowerCase();
    return text.includes(q);
  });
}

export function getStaticPriceEntries(limit = 120) {
  return Object.entries(STATIC_CROP_PRICES)
    .slice(0, limit)
    .map(([name, value]) => ({ crop: name, price: value }));
}

