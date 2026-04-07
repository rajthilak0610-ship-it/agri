import React from "react";
import {
  CloudRain,
  Droplets,
  Leaf,
  Sparkles,
  Sprout,
  SunMedium,
  Thermometer,
  Wind,
} from "lucide-react";
import AutoMedia from "./AutoMedia.jsx";

const weatherTone = {
  sunny: {
    icon: SunMedium,
    label: "Clear sky",
    accent: "from-[#dff4ec] via-white to-[#eef8ff]",
    iconWrap: "bg-[#e7f6d5] text-[#246b39]",
  },
  rain: {
    icon: CloudRain,
    label: "Rain watch",
    accent: "from-[#e8f4ff] via-white to-[#e7faf5]",
    iconWrap: "bg-[#dff0ff] text-[#2a6ea8]",
  },
  cloud: {
    icon: CloudRain,
    label: "Cloud watch",
    accent: "from-[#f0f7f7] via-white to-[#edf5ff]",
    iconWrap: "bg-[#ebf0f5] text-[#4a6172]",
  },
};

const soilTone = {
  Good: {
    label: "Safe",
    accent: "bg-[#eaf7ef] text-[#1f7a63]",
    ring: "ring-[#d4ecdc]",
  },
  Fair: {
    label: "Attention",
    accent: "bg-[#fff6dc] text-[#9a6a00]",
    ring: "ring-[#f7df9c]",
  },
  Risk: {
    label: "Risk",
    accent: "bg-[#fde9e7] text-[#b44432]",
    ring: "ring-[#f2c2bb]",
  },
};

const recommendationTone = {
  card: "from-[#183d38] via-[#1f7a63] to-[#73b59f]",
  badge: "bg-white/14 border-white/15 text-white/80",
};

export const WeatherCard = ({
  temperature = 28,
  condition = "Sunny",
  humidity = 65,
  windSpeed = 12,
  rainfall = 0,
  location = "Your Farm",
}) => {
  const key = condition.toLowerCase().includes("rain")
    ? "rain"
    : condition.toLowerCase().includes("cloud")
      ? "cloud"
      : "sunny";
  const tone = weatherTone[key];
  const Icon = tone.icon;

  return (
    <section
      className={`agri-panel relative overflow-hidden rounded-[32px] border border-white/70 bg-gradient-to-br ${tone.accent} p-6 md:p-7`}
    >
      <div className="absolute right-6 top-6 h-24 w-24 rounded-full bg-white/60 blur-2xl" />
      <div className="relative flex items-start justify-between gap-4">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#d5e8df] bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-[#36554c]">
            <Sparkles className="h-3.5 w-3.5" />
            Weather Summary
          </div>
          <div>
            <p className="text-sm font-medium text-[#45645d]">{location}</p>
            <h3 className="mt-2 text-4xl font-semibold tracking-tight text-[#14312b] md:text-5xl">
              {temperature}°C
            </h3>
            <p className="mt-2 text-lg font-medium text-[#31524a]">{condition}</p>
          </div>
        </div>

        <div className={`agri-ai-glow flex h-16 w-16 items-center justify-center rounded-[22px] ${tone.iconWrap}`}>
          <Icon className="h-8 w-8" />
        </div>
      </div>

      <div className="relative mt-6 grid grid-cols-3 gap-3">
        <div className="agri-glass rounded-[24px] p-4">
          <Droplets className="mb-3 h-4 w-4 text-[#1f7a63]" />
          <p className="text-xs uppercase tracking-[0.2em] text-[#67827b]">Humidity</p>
          <p className="mt-1 text-2xl font-semibold text-[#16302b]">{humidity}%</p>
        </div>
        <div className="agri-glass rounded-[24px] p-4">
          <Wind className="mb-3 h-4 w-4 text-[#2a6ea8]" />
          <p className="text-xs uppercase tracking-[0.2em] text-[#67827b]">Wind</p>
          <p className="mt-1 text-2xl font-semibold text-[#16302b]">{windSpeed}</p>
        </div>
        <div className="agri-glass rounded-[24px] p-4">
          <CloudRain className="mb-3 h-4 w-4 text-[#8b5e3c]" />
          <p className="text-xs uppercase tracking-[0.2em] text-[#67827b]">Rain</p>
          <p className="mt-1 text-2xl font-semibold text-[#16302b]">{rainfall} mm</p>
        </div>
      </div>
    </section>
  );
};

export const SoilStatusCard = ({
  status = "Good",
  pH = 6.8,
  moisture = 65,
  nitrogen = "High",
  suggestion,
}) => {
  const tone = soilTone[status] || soilTone.Risk;

  return (
    <section className="agri-panel rounded-[32px] p-6 md:p-7">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#69847c]">Field Health</p>
          <h3 className="mt-3 text-3xl font-semibold tracking-tight text-[#14312b] md:text-4xl">{status}</h3>
          <p className="mt-2 max-w-xs text-base leading-7 text-[#4c6660]">
            Soil health is translated into simple signals so farmers can act with confidence.
          </p>
        </div>
        <div className={`rounded-full px-4 py-2 text-sm font-semibold ring-1 ${tone.accent} ${tone.ring}`}>{tone.label}</div>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-3">
        <div className="rounded-[24px] bg-[#f7faf7] p-4">
          <Thermometer className="mb-3 h-4 w-4 text-[#8b5e3c]" />
          <p className="text-xs uppercase tracking-[0.2em] text-[#67827b]">pH</p>
          <p className="mt-1 text-2xl font-semibold text-[#16302b]">{pH}</p>
        </div>
        <div className="rounded-[24px] bg-[#f7faf7] p-4">
          <Droplets className="mb-3 h-4 w-4 text-[#2a6ea8]" />
          <p className="text-xs uppercase tracking-[0.2em] text-[#67827b]">Moisture</p>
          <p className="mt-1 text-2xl font-semibold text-[#16302b]">{moisture}%</p>
        </div>
        <div className="rounded-[24px] bg-[#f7faf7] p-4">
          <Leaf className="mb-3 h-4 w-4 text-[#1f7a63]" />
          <p className="text-xs uppercase tracking-[0.2em] text-[#67827b]">Nitrogen</p>
          <p className="mt-1 text-lg font-semibold text-[#16302b]">{nitrogen}</p>
        </div>
      </div>

      {suggestion ? (
        <div className="mt-5 rounded-[24px] border border-[#dceae3] bg-[#f9fcfa] p-4 text-base leading-7 text-[#32534b]">
          <span className="font-semibold text-[#1f7a63]">AI note:</span> {suggestion}
        </div>
      ) : null}
    </section>
  );
};

export const RecommendedCropCard = ({
  cropName = "Paddy",
  image,
  reason,
  waterNeeded = true,
  action,
}) => {
  return (
    <section className={`relative overflow-hidden rounded-[36px] bg-gradient-to-br ${recommendationTone.card} p-7 text-white shadow-[0_30px_80px_rgba(31,122,99,0.35)]`}>
      <div className="absolute inset-y-0 right-0 w-1/2 bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.22),_transparent_54%)]" />
      <div className="relative">
        <div className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] ${recommendationTone.badge}`}>
          <Sparkles className="h-3.5 w-3.5" />
          AI Recommendation
        </div>

        <div className="mt-5 grid gap-5 md:grid-cols-[1.1fr_0.9fr] md:items-center">
          <div>
            <h2 className="text-4xl font-semibold tracking-tight md:text-5xl">{cropName}</h2>
            <p className="mt-3 max-w-lg text-lg leading-8 text-white/84">
              {reason || "This crop matches the soil, season, and water conditions best right now."}
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <div className="rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm text-white/88">
                Profit friendly
              </div>
              <div className="rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm text-white/88">
                {waterNeeded ? "Needs daily water check" : "Lower water need"}
              </div>
              <div className="rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm text-white/88">
                Farmer-safe guidance
              </div>
            </div>

            {action ? (
              <button
                onClick={action}
                className="mt-7 inline-flex items-center gap-3 rounded-full bg-white px-6 py-3 text-base font-semibold text-[#174f46] transition-transform hover:-translate-y-0.5"
              >
                <Sprout className="h-4 w-4" />
                Start this crop
              </button>
            ) : null}
          </div>

          <div className="overflow-hidden rounded-[28px] border border-white/10 bg-white/10 p-2 backdrop-blur-sm">
            {image ? (
              <AutoMedia
                imageSrc={image}
                alt={cropName}
                className="hero-media h-60 w-full rounded-[22px] object-cover"
              />
            ) : (
              <div className="flex h-60 items-center justify-center rounded-[22px] bg-white/10 text-white/80">
                <Leaf className="h-10 w-10" />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default { WeatherCard, SoilStatusCard, RecommendedCropCard };
