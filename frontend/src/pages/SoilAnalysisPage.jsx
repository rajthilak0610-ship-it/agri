import React, { useEffect, useMemo, useState } from "react";
import { AICard, PageSectionHeader, StatusIndicatorBadge } from "../components/system/FarmDesignSystem";
import { useGlobalFarm } from "../context/GlobalFarmContext";
import { BrainCircuit, CloudSun, TrendingUp, ShieldAlert, Sprout } from "lucide-react";

const BASE_ACRES = 5;
const GPS_COORDS = { lat: 9.9252, lon: 78.1198 };

const SOIL_ROWS = [
  {
    key: "nitrogen",
    label: "Nitrogen (N)",
    value: 32,
    status: "Low (mg/kg)",
    tone: "low",
    tip: "Nitrogen supports leafy growth and healthy green color.",
  },
  {
    key: "phosphorus",
    label: "Phosphorus (P)",
    value: 58,
    status: "Medium (mg/kg)",
    tone: "medium",
    tip: "Phosphorus helps root strength and early crop development.",
  },
  {
    key: "potassium",
    label: "Potassium (K)",
    value: 74,
    status: "Good (mg/kg)",
    tone: "good",
    tip: "Potassium improves stress tolerance and grain quality.",
  },
  {
    key: "ph",
    label: "pH",
    value: 64,
    status: "Good (6.4)",
    tone: "ph",
    tip: "pH controls nutrient availability in soil.",
  },
  {
    key: "organicCarbon",
    label: "Organic Carbon",
    value: 28,
    status: "Low (%)",
    tone: "low",
    tip: "Organic carbon improves soil life and water retention.",
  },
];

const TONE = {
  low: { bar: "#d66b5f", text: "#bf4c42" },
  medium: { bar: "#d59a42", text: "#ba7f28" },
  good: { bar: "#4a8d3d", text: "#3d7a33" },
  ph: { bar: "#5f99cc", text: "#4e86b8" },
};

const FERTILISER_BASE = [
  { name: "Urea (N source)", why: "Nitrogen is low", qtyForFiveAcres: 100, unit: "kg" },
  { name: "DAP (P+N)", why: "Boost phosphorus", qtyForFiveAcres: 75, unit: "kg" },
  { name: "MOP (K source)", why: "Potassium adequate", qtyForFiveAcres: 40, unit: "kg" },
  { name: "Lime", why: "Raise pH from 6.4 to 6.8", qtyForFiveAcres: 250, unit: "kg" },
];

function formatAcreLabel(value) {
  return `${value} ${value === 1 ? "acre" : "acres"}`;
}

export default function SoilAnalysisPage() {
  const { setSoilData } = useGlobalFarm();
  const [gpsLoading, setGpsLoading] = useState(true);
  const [landSize, setLandSize] = useState(5);
  const [animateBars, setAnimateBars] = useState(false);

  useEffect(() => {
    const loadingTimer = setTimeout(() => {
      setGpsLoading(false);
      setAnimateBars(true);
    }, 900);
    return () => clearTimeout(loadingTimer);
  }, []);

  const fertiliserPlan = useMemo(() => {
    return FERTILISER_BASE.map((item) => {
      const scaled = Math.round((item.qtyForFiveAcres / BASE_ACRES) * landSize);
      return { ...item, scaledQty: scaled };
    });
  }, [landSize]);

  useEffect(() => {
    setSoilData({
      location: "Kottayam, Kerala",
      gps: GPS_COORDS,
      ph: 6.4,
      moisture: 62, 
      nutrients: {
        nitrogen: "Low",
        phosphorus: "Medium",
        potassium: "Good",
        organicCarbon: "Low",
      },
      landSizeAcres: landSize,
      fertiliserPlan,
      mode: "demo-gps-auto",
    });
  }, [landSize, fertiliserPlan, setSoilData]);

  return (
    <div className="space-y-6">
      <section className="agri-hero px-6 py-8 md:px-8">
        <PageSectionHeader
          eyebrow="Soil Intelligence"
          title="AI Soil Analysis"
          description="Auto-generated from GPS context with instant recommendation output."
        />
      </section>

      <section className="space-y-6">
        <AICard className="p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-[18px] bg-emerald-500/10 text-emerald-600">
              <BrainCircuit className="h-6 w-6" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-600">AI Approach & Synthesis</p>
              <h3 className="text-2xl font-semibold tracking-tight text-[#14312b]">Predictive Soil & Weather Report</h3>
            </div>
          </div>
          
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {/* Weather + Soil Synthesis */}
            <div className="rounded-[20px] bg-[#f7faf8] p-5">
              <div className="flex items-center gap-2 mb-3 text-[#14312b]">
                <CloudSun className="h-5 w-5 text-amber-500" />
                <h4 className="font-bold">Weather Integration</h4>
              </div>
              <p className="text-[13px] leading-relaxed text-[#4d6660]">
                Current GPS coordinates (Kerala region) indicate upcoming hot and humid weather (average 34°C, 65% humidity) with light scattered showers expected in 48 hours. The combination of <b>low organic carbon</b> and heat increases the risk of rapid moisture loss. 
              </p>
            </div>

            {/* Yield Prediction */}
            <div className="rounded-[20px] bg-[#f7faf8] p-5">
              <div className="flex items-center gap-2 mb-3 text-[#14312b]">
                <TrendingUp className="h-5 w-5 text-blue-500" />
                <h4 className="font-bold">Yield Prediction</h4>
              </div>
              <p className="text-[13px] leading-relaxed text-[#4d6660]">
                Without intervention, projected yield for major cash crops is <b>15-20% below standard</b> due to Nitrogen scarcity. If the prescribed Urea and DAP are applied before the incoming showers, root strength (Phosphorus) will rapidly absorb the nutrients, pushing predicted yields to <b>Optimal levels (+12% baseline)</b>.
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-[20px] border border-rose-500/15 bg-rose-50/50 p-5">
            <div className="flex items-center gap-2 mb-2">
               <ShieldAlert className="h-5 w-5 text-rose-500" />
               <h4 className="font-bold text-rose-900">Critical Action Alert</h4>
            </div>
            <p className="text-[13px] leading-relaxed text-rose-800/80">
              Your soil pH is currently 6.4 (slightly acidic). The high Potassium levels are good, but the low Nitrogen means immediate base fertilization is required. <b>Immediate action:</b> Apply Lime and Urea within the next 3 days to stabilize soil biome before active planting.
            </p>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <StatusIndicatorBadge tone="healthy">AI Synthesized</StatusIndicatorBadge>
            <StatusIndicatorBadge tone="info">Weather: Active</StatusIndicatorBadge>
            <StatusIndicatorBadge tone="warning">pH Watch</StatusIndicatorBadge>
            <StatusIndicatorBadge tone="healthy">kerala Region Logic</StatusIndicatorBadge>
          </div>
        </AICard>

        <AICard className="p-6" accent="blue">
          <p className="text-2xl font-semibold tracking-tight text-[#14312b]">
            SOIL REPORT {"\u2014"} AUTO-GENERATED FROM GPS (Kottayam, Kerala)
          </p>
          <p className="mt-2 text-xs uppercase tracking-[0.18em] text-[#6f857f]">
            GPS: {GPS_COORDS.lat}, {GPS_COORDS.lon} {gpsLoading ? "- Detecting location..." : "- Location confirmed"}
          </p>

          {gpsLoading ? (
            <div className="mt-5 space-y-3">
              {[1, 2, 3, 4, 5].map((line) => (
                <div key={line} className="h-9 animate-pulse rounded-xl bg-[#edf3ef]" />
              ))}
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {SOIL_ROWS.map((row) => {
                const colors = TONE[row.tone];
                return (
                  <div key={row.key}>
                    <div className="mb-1 flex items-center justify-between gap-3">
                      <p className="text-base font-semibold text-[#2d453e]">
                        {row.label}
                        <span
                          title={row.tip}
                          className="ml-2 inline-flex h-5 w-5 cursor-help items-center justify-center rounded-full bg-[#eef3ef] text-xs text-[#5f7771]"
                        >
                          ?
                        </span>
                      </p>
                      <p className="text-base font-semibold" style={{ color: colors.text }}>
                        {row.status}
                      </p>
                    </div>
                    <div className="h-4 w-full overflow-hidden rounded-full bg-[#e8ede9]">
                      <div
                        className="h-full rounded-full transition-all duration-700 ease-out"
                        style={{
                          width: animateBars ? `${row.value}%` : "0%",
                          backgroundColor: colors.bar,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </AICard>

        <AICard className="p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <label htmlFor="land-size" className="text-2xl font-semibold tracking-tight text-[#14312b]">
              Land Size
            </label>
            <p className="text-3xl font-semibold text-[#14312b]">{formatAcreLabel(landSize)}</p>
          </div>
          <input
            id="land-size"
            type="range"
            min="1"
            max="20"
            step="1"
            value={landSize}
            onChange={(e) => setLandSize(Number(e.target.value))}
            className="mt-4 h-2 w-full cursor-pointer appearance-none rounded-full bg-[#dbe5de]"
          />
        </AICard>

        <AICard className="p-0 overflow-hidden">
          <div className="border-b border-[#e4ece6] px-6 py-5">
            <p className="text-2xl font-semibold tracking-tight text-[#14312b]">
              Fertiliser prescription {"\u2014"} auto-calculated for your land
            </p>
          </div>
          <div className="divide-y divide-[#e4ece6]">
            {fertiliserPlan.map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between gap-6 px-6 py-4 transition-all duration-300 ease-out"
              >
                <div>
                  <p className="text-2xl font-semibold tracking-tight text-[#14312b]">{item.name}</p>
                  <p className="mt-1 text-sm font-medium text-[#5a726c]">{item.why}</p>
                </div>
                <div className="text-right">
                  <p className="text-4xl font-semibold tracking-tight text-[#14312b]">
                    {item.scaledQty} {item.unit}
                  </p>
                  <p className="text-base font-medium text-[#6b837d]">for {formatAcreLabel(landSize)}</p>
                </div>
              </div>
            ))}
          </div>
        </AICard>
      </section>
    </div>
  );
}
