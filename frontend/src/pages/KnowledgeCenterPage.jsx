import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { AICard, ActionButton, PageSectionHeader, StatusIndicatorBadge } from "../components/system/FarmDesignSystem";
import { useFarmer } from "../context/FarmerContext";
import { buildKnowledgeResponse } from "../utils/knowledgeEngine";

const PRICE_TICKER = [
  { crop: "Paddy", price: 22, unit: "kg", icon: "PADDY" },
  { crop: "Banana", price: 48, unit: "kg", icon: "BANANA" },
  { crop: "Coconut", price: 35, unit: "unit", icon: "COCONUT" },
  { crop: "Chilli", price: 120, unit: "kg", icon: "CHILLI" },
  { crop: "Basil", price: 300, unit: "kg", icon: "BASIL" },
  { crop: "Mango", price: 60, unit: "kg", icon: "MANGO" },
];

const SCHEME_CARDS = [
  { name: "PM-KISAN", benefit: "Rs6000/year", eligibility: "All small farmers", status: "Active" },
  { name: "Crop Insurance", benefit: "Up to 90% loss cover", eligibility: "Registered farmers", status: "Open" },
  { name: "Soil Health Card", benefit: "Free soil analysis", eligibility: "All farmers", status: "Active" },
];

const APPLICATION_STEPS = [
  "Register (Aadhaar + Mobile)",
  "Fill Application Form",
  "Upload Land Documents",
  "Submit Application",
  "Verification by Officer",
  "Approval and Benefit Transfer",
];

const TRACKING_DATA = {
  application_id: "TN2026AG1234",
  status: "Processing",
  progress: 60,
};

const SOIL_REPORT = {
  soil_type: "Loamy",
  ph: 6.8,
  nitrogen: "Medium",
  phosphorus: "High",
  potassium: "Low",
  moisture: "22%",
  organic_carbon: "0.75%",
};

const AI_INSIGHTS = [
  "Soil is ideal for Banana and Coconut",
  "Potassium is low. Add Potash fertilizers",
  "Moisture is slightly low. Recommend irrigation in 2 days",
];

function toneForStatus(status) {
  if (status === "Active") return "healthy";
  if (status === "Open") return "warning";
  return "danger";
}

function progressMeta(label) {
  if (label === "Submitted" || label === "Verified") return { done: true, tone: "healthy" };
  if (label === "Processing") return { done: false, tone: "warning" };
  return { done: false, tone: "danger" };
}

function SoilBar({ label, value, pct, color, hint }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-sm">
        <p className="font-semibold text-[#14312b]">{label}</p>
        <p className="text-[#58706a]">{value}</p>
      </div>
      <div className="h-2 w-full rounded-full bg-[#e7eee9]">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      {hint ? <p className="text-xs text-[#6f857f]">{hint}</p> : null}
    </div>
  );
}

export default function KnowledgeCenterPage() {
  const { t } = useTranslation();
  const { farmerCtx } = useFarmer();
  const [animatedProgress, setAnimatedProgress] = useState(0);
  const [showWeatherPopup, setShowWeatherPopup] = useState(false);
  const region = farmerCtx?.state || "Kerala";
  const generated = useMemo(() => buildKnowledgeResponse({ cropInput: "Paddy", regionInput: region }), [region]);

  const tickerLine = useMemo(
    () => PRICE_TICKER.map((item) => `${item.icon} ${item.crop} - Rs${item.price}/${item.unit}`).join("   |   "),
    []
  );

  useEffect(() => {
    let progress = 0;
    const timer = setInterval(() => {
      progress += 2;
      setAnimatedProgress(Math.min(progress, TRACKING_DATA.progress));
      if (progress >= TRACKING_DATA.progress) clearInterval(timer);
    }, 24);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setShowWeatherPopup(true), 450);
    return () => clearTimeout(timer);
  }, []);

  const speakSoilReport = () => {
    if (!window?.speechSynthesis) return;
    const text = `Soil report: Soil type ${SOIL_REPORT.soil_type}. pH ${SOIL_REPORT.ph}. Nitrogen ${SOIL_REPORT.nitrogen}. Phosphorus ${SOIL_REPORT.phosphorus}. Potassium ${SOIL_REPORT.potassium}. Moisture ${SOIL_REPORT.moisture}. Organic carbon ${SOIL_REPORT.organic_carbon}.`;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
  };

  const downloadSoilReport = () => {
    const rows = [
      "Soil Full Report",
      `Soil Type: ${SOIL_REPORT.soil_type}`,
      `pH: ${SOIL_REPORT.ph}`,
      `Nitrogen: ${SOIL_REPORT.nitrogen}`,
      `Phosphorus: ${SOIL_REPORT.phosphorus}`,
      `Potassium: ${SOIL_REPORT.potassium}`,
      `Moisture: ${SOIL_REPORT.moisture}`,
      `Organic Carbon: ${SOIL_REPORT.organic_carbon}`,
      "",
      "AI Insights:",
      ...AI_INSIGHTS,
    ];
    const blob = new Blob([rows.join("\n")], { type: "text/plain;charset=utf-8" });
    const href = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = href;
    link.download = "soil-report.txt";
    link.click();
    URL.revokeObjectURL(href);
  };

  return (
    <div className="space-y-6">
      <style>{`
        @keyframes kcTicker {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
      `}</style>

      <section className="agri-hero px-6 py-8 md:px-8">
        <PageSectionHeader
          eyebrow={t("knowledge.eyebrow", { defaultValue: "Knowledge Center" })}
          title="AgriSakha Farming Knowledge Engine"
          description="Everything about farming from crop science to schemes, prices, and soil intelligence."
        />
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.25fr_1fr]">
        <div className="space-y-4">
          <AICard className="p-6">
            <PageSectionHeader eyebrow="Crop Knowledge Engine" title={`${generated.crop} - Practical Guide`} description="Simple and complete crop intelligence." />
            <div className="mt-4 space-y-2 text-sm text-[#58706a]">
              <p><span className="font-semibold text-[#14312b]">Where grown:</span> {generated.where_grown}</p>
              <p><span className="font-semibold text-[#14312b]">Ideal climate:</span> {generated.climate}</p>
              <p><span className="font-semibold text-[#14312b]">Suitable soil:</span> {generated.soil}</p>
              <p><span className="font-semibold text-[#14312b]">Sowing time:</span> {generated.sowing_time}</p>
              <p><span className="font-semibold text-[#14312b]">Harvest time:</span> {generated.harvest_time}</p>
              <p><span className="font-semibold text-[#14312b]">Growth duration:</span> {generated.growth_duration}</p>
              <p><span className="font-semibold text-[#14312b]">Uses:</span> {generated.uses}</p>
              <p><span className="font-semibold text-[#14312b]">Price:</span> {generated.price}</p>
            </div>
          </AICard>

          <AICard className="p-6">
            <PageSectionHeader eyebrow="Location-Based Insight" title={`${generated.region} Farming Strategy`} description="Region-specific practical farming guidance." />
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <div className="rounded-2xl bg-[#f7faf8] p-4">
                <p className="text-sm font-semibold text-[#14312b]">Recommended farming style</p>
                <ul className="mt-2 space-y-1 text-sm text-[#58706a]">
                  {generated.location_farming_style.map((item) => <li key={item}>- {item}</li>)}
                </ul>
              </div>
              <div className="rounded-2xl bg-[#edf5fb] p-4">
                <p className="text-sm font-semibold text-[#14312b]">Best water sources</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {generated.water_sources.map((item) => <StatusIndicatorBadge key={item} tone="info">{item}</StatusIndicatorBadge>)}
                </div>
              </div>
            </div>
            <div className="mt-4 rounded-2xl bg-[#ecf6ef] p-4 text-[#1f7a63]">
              <p className="text-2xl font-semibold">{generated.usage}</p>
              <p className="mt-1 text-sm">System adoption: 10,000+ farmers.</p>
            </div>
          </AICard>
        </div>

        <div className="space-y-4">
          <AICard className="overflow-hidden p-0">
            <div className="bg-[#1f7a63] px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-white">Live Crop Price Marquee</div>
            <div className="group overflow-hidden bg-[#edf6ef] py-3">
              <div className="flex w-[200%] animate-[kcTicker_22s_linear_infinite] whitespace-nowrap group-hover:[animation-play-state:paused]">
                <p className="w-1/2 pr-6 text-sm font-medium text-[#1f5f43]">{tickerLine}</p>
                <p className="w-1/2 pr-6 text-sm font-medium text-[#1f5f43]">{tickerLine}</p>
              </div>
            </div>
          </AICard>

          <AICard className="p-5">
            <PageSectionHeader eyebrow="Government Schemes" title="Schemes and Subsidies" description="India-focused programs for farmers." />
            <div className="mt-4 space-y-3">
              {SCHEME_CARDS.map((scheme) => (
                <div key={scheme.name} className="rounded-2xl border border-[#e2eae4] bg-white p-4 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-base font-semibold text-[#14312b]">{scheme.name}</p>
                    <StatusIndicatorBadge tone={toneForStatus(scheme.status)}>{scheme.status}</StatusIndicatorBadge>
                  </div>
                  <p className="mt-1 text-sm text-[#1f7a63]">{scheme.benefit}</p>
                  <p className="text-sm text-[#58706a]">Eligibility: {scheme.eligibility}</p>
                </div>
              ))}
            </div>
          </AICard>

          <AICard className="p-5">
            <PageSectionHeader eyebrow="Application Flow" title="Scheme Process and Tracking" description={`Application ID: ${TRACKING_DATA.application_id}`} />
            <div className="mt-3 space-y-2">
              {APPLICATION_STEPS.map((step, idx) => (
                <div key={step} className="flex items-start gap-3">
                  <div className={`mt-0.5 h-6 w-6 rounded-full text-center text-xs leading-6 ${idx < 3 ? "bg-[#2d7a3a] text-white" : "bg-[#e7eee9] text-[#58706a]"}`}>
                    {idx + 1}
                  </div>
                  <p className="text-sm text-[#58706a]">{step}</p>
                </div>
              ))}
            </div>

            <div className="mt-4 rounded-2xl bg-[#f7faf8] p-4">
              <div className="mb-2 flex items-center justify-between text-sm">
                <p className="font-semibold text-[#14312b]">Tracking Status</p>
                <p className="font-semibold text-[#ba7f28]">{TRACKING_DATA.status}</p>
              </div>
              <div className="h-2 w-full rounded-full bg-[#e4ece6]">
                <div className="h-full rounded-full bg-[#d39a43] transition-all duration-700" style={{ width: `${animatedProgress}%` }} />
              </div>
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                {["Submitted", "Verified", "Processing", "Pending Approval"].map((item) => {
                  const meta = progressMeta(item);
                  return (
                    <StatusIndicatorBadge key={item} tone={meta.tone}>
                      {meta.done ? "OK" : item === "Processing" ? "..." : "--"} {item}
                    </StatusIndicatorBadge>
                  );
                })}
              </div>
            </div>
          </AICard>

          <AICard className="p-5">
            <PageSectionHeader eyebrow="Soil Full Report" title="Loamy Soil Dashboard" description="Data-rich simulation with practical AI guidance." />
            <div className="mt-4 grid gap-4 md:grid-cols-[1fr_auto]">
              <div className="space-y-3">
                <SoilBar label="pH Level" value={String(SOIL_REPORT.ph)} pct={74} color="bg-[#5f99cc]" hint="Blue = pH stability range" />
                <SoilBar label="Nitrogen (N)" value={SOIL_REPORT.nitrogen} pct={58} color="bg-[#d39a43]" hint="Yellow = moderate" />
                <SoilBar label="Phosphorus (P)" value={SOIL_REPORT.phosphorus} pct={88} color="bg-[#2d7a3a]" hint="Green = optimal" />
                <SoilBar label="Potassium (K)" value={SOIL_REPORT.potassium} pct={34} color="bg-[#c2534c]" hint="Red = deficient" />
                <SoilBar label="Moisture" value={SOIL_REPORT.moisture} pct={46} color="bg-[#d39a43]" />
                <SoilBar label="Organic Carbon" value={SOIL_REPORT.organic_carbon} pct={41} color="bg-[#d39a43]" />
                <div className="rounded-xl bg-[#f7faf8] p-3 text-sm text-[#58706a]">
                  <span className="font-semibold text-[#14312b]">Soil Type:</span> {SOIL_REPORT.soil_type}
                </div>
              </div>
              <div className="mx-auto h-32 w-32 rounded-full p-[10px]" style={{ background: "conic-gradient(#2d7a3a 0deg 250deg, #e7eee9 250deg 360deg)" }}>
                <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-white text-center">
                  <p className="text-2xl font-semibold text-[#14312b]">78%</p>
                  <p className="text-xs text-[#58706a]">Soil Health</p>
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-2xl bg-[#eef7ef] p-4">
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#1f7a63]">AI Insights</p>
              <div className="mt-2 space-y-1 text-sm text-[#58706a]">
                {AI_INSIGHTS.map((item) => <p key={item}>{item}</p>)}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <ActionButton variant="secondary" size="sm" onClick={speakSoilReport}>Speak Soil Report</ActionButton>
              <ActionButton variant="secondary" size="sm" onClick={downloadSoilReport}>Download Report</ActionButton>
            </div>

            {showWeatherPopup ? (
              <div className="mt-4 rounded-2xl border border-[#d9e6df] bg-[#f7fbff] p-4 shadow-sm transition-all duration-500">
                <p className="text-sm font-semibold text-[#14312b]">Smart Weather Alert - Kerala</p>
                <p className="mt-1 text-sm text-[#58706a]">Rain expected tomorrow.</p>
                <p className="text-sm text-[#1f7a63]">Skip irrigation today. Save 30% water.</p>
              </div>
            ) : null}
          </AICard>
        </div>
      </section>
    </div>
  );
}
