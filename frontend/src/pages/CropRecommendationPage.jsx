import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AICard, ActionButton, StatusIndicatorBadge } from "../components/system/FarmDesignSystem";
import { useGlobalFarm } from "../context/GlobalFarmContext";

const DISTRICTS = ["Kottayam", "Palakkad", "Thrissur", "Alappuzha"];

const CROP_GROUPS = [
  {
    key: "exotic",
    label: "EXOTIC FRUITS",
    line: "bg-[#2d7a3a]",
    tabs: ["all", "exotic"],
    items: [
      { name: "Rambutan", botanical: "Nephelium lappaceum", profit: "Rs80,000-1.2L", tag: "Exotic fruit", harvest: "5-6 years to harvest", difficulty: "Medium", icon: "R", recommended: true, recommendationNote: "High Profit | Export Demand" },
      { name: "Dragon fruit", botanical: "Hylocereus undatus", profit: "Rs60,000-90,000", tag: "Exotic fruit", harvest: "18 months to harvest", difficulty: "Easy", icon: "D" },
      { name: "Mangosteen", botanical: "Garcinia mangostana", profit: "Rs1.5L-2.5L", tag: "Exotic fruit", harvest: "8-10 years to harvest", difficulty: "Hard", icon: "M" },
    ],
  },
  {
    key: "cash",
    label: "SPECIALIZED CASH CROPS",
    line: "bg-[#ba7f28]",
    tabs: ["all", "cash"],
    items: [
      { name: "Nutmeg", botanical: "Myristica fragrans", profit: "Rs70,000-1.0L", tag: "Specialized cash crop", harvest: "6-8 years to harvest", difficulty: "Medium", icon: "N", recommended: true, recommendationNote: "Long-term Revenue" },
      { name: "Vanilla", botanical: "Vanilla planifolia", profit: "Rs1.2L-2.0L", tag: "Specialized cash crop", harvest: "24 months to harvest", difficulty: "Hard", icon: "V" },
    ],
  },
  {
    key: "modern",
    label: "MODERN AGRIBUSINESS VENTURES",
    line: "bg-[#5f99cc]",
    tabs: ["all", "modern"],
    items: [
      { name: "Basil", botanical: "Ocimum basilicum", profit: "Rs90,000-1.5L", tag: "Modern agribusiness", harvest: "45 days to harvest", difficulty: "Easy", icon: "B", recommended: true, recommendationNote: "Fast Growth | High ROI" },
      { name: "Moringa (drumstick)", botanical: "Moringa oleifera", profit: "Rs50,000-75,000", tag: "Modern agribusiness", harvest: "8 months to harvest", difficulty: "Easy", icon: "Mo" },
      { name: "Stevia", botanical: "Stevia rebaudiana", profit: "Rs1.0L-1.8L", tag: "Modern agribusiness", harvest: "4 months to harvest", difficulty: "Easy", icon: "S" },
    ],
  },
];

const TRADITIONAL = [
  { name: "Paddy (rice)", value: "Rs10,000-15,000 /acre/season", note: "Requires flat waterlogged fields. High water + labour. Two seasons/year max." },
  { name: "Wheat", value: "Rs12,000-18,000 /acre/season", note: "Stable staple crop but lower profitability in humid Kerala belts." },
  { name: "Millets", value: "Rs10,000-16,000 /acre/season", note: "Climate-resilient staple but lower margin than premium crops." },
];

function CropCard({ crop, onSelect }) {
  return (
    <AICard className="p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#ecf3ef] text-sm font-semibold text-[#14312b]">{crop.icon}</div>
        {crop.recommended ? <StatusIndicatorBadge tone="healthy">Recommended</StatusIndicatorBadge> : null}
      </div>
      <h3 className="mt-3 text-2xl font-semibold tracking-tight text-[#14312b]">{crop.name}</h3>
      <p className="text-sm italic text-[#5f7771]">{crop.botanical}</p>
      {crop.recommended ? <p className="mt-1 text-xs font-semibold text-[#1f7a63]">{crop.recommendationNote}</p> : null}
      <p className="mt-2 text-3xl font-semibold text-[#1e6453]">{crop.profit}</p>
      <p className="text-xs text-[#5f7771]">/acre/yr</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <StatusIndicatorBadge tone="healthy">{crop.tag}</StatusIndicatorBadge>
        <span className="text-xs text-[#5f7771]">{crop.harvest}</span>
        <span className="text-xs font-semibold text-[#14312b]">{crop.difficulty}</span>
      </div>
      <ActionButton className="mt-4 w-full" onClick={() => onSelect(crop.name)}>
        Select Crop
      </ActionButton>
    </AICard>
  );
}

export default function CropRecommendationPage() {
  const navigate = useNavigate();
  const { setCrop, addAlert } = useGlobalFarm();
  const [activeTab, setActiveTab] = useState("all");
  const [district, setDistrict] = useState("Kottayam");

  const visibleGroups = useMemo(() => {
    if (activeTab === "traditional") return [];
    return CROP_GROUPS.map((group) => ({
      ...group,
      items: activeTab === "all" ? group.items : group.tabs.includes(activeTab) ? group.items : [],
    })).filter((group) => group.items.length > 0);
  }, [activeTab]);

  const onSelectCrop = (name) => {
    setCrop(name);
    localStorage.setItem("selectedCrop", name);
    localStorage.setItem("selectedDistrict", district);
    if (!localStorage.getItem("selectedCropStartDate")) {
      localStorage.setItem("selectedCropStartDate", new Date().toISOString());
    }
    addAlert(`${name} selected from GPS ranked recommendations.`, "success", "crop");
    navigate("/timeline");
  };

  return (
    <div className="space-y-6">
      <section className="agri-hero px-6 py-8 md:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <h2 className="text-4xl font-semibold tracking-tight text-[#14312b]">Crop Recommendation {"\u2014"} {district}, Kerala</h2>
            <p className="mt-2 text-sm text-[#5f7771]">GPS-based - ranked by profit potential - select any crop to see full growth timeline</p>
            <div className="mt-4 rounded-[14px] bg-[#f4f8f5] px-4 py-3">
              <p className="text-sm font-semibold text-[#14312b]">Kottayam, Kerala - 9.59N 76.52E</p>
              <p className="text-xs text-[#5f7771]">Red laterite soil - pH 5.5-6.5 - 3000mm rainfall - 23-32C - Humid tropical</p>
            </div>
          </div>
          <select
            className="rounded-xl border border-[#d7e3de] bg-white/80 p-3 text-sm text-[#14312b]"
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
          >
            {DISTRICTS.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {[
            { key: "all", label: "All crops" },
            { key: "exotic", label: "Exotic fruits" },
            { key: "cash", label: "Specialized cash crops" },
            { key: "modern", label: "Modern agribusiness" },
            { key: "traditional", label: "Traditional (low priority)" },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                activeTab === tab.key ? "bg-[#2d7a3a] text-white" : "bg-[#edf4ef] text-[#2f4d45] hover:bg-[#e5efe8]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {visibleGroups.map((group) => (
        <section key={group.key} className="space-y-4">
          <div className="flex items-center gap-3 px-1">
            <span className={`h-[2px] w-8 rounded-full ${group.line}`} />
            <p className="text-sm font-semibold tracking-[0.14em] text-[#2f4d45]">{group.label}</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {group.items.map((crop) => (
              <CropCard key={crop.name} crop={crop} onSelect={onSelectCrop} />
            ))}
          </div>
        </section>
      ))}

      <AICard className="p-6">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="text-2xl font-semibold tracking-tight text-[#14312b]">Traditional crops</h3>
          <StatusIndicatorBadge tone="warning">Low priority for Kottayam</StatusIndicatorBadge>
        </div>
        <div className="mt-4 divide-y divide-[#e3ebe5] opacity-75">
          {TRADITIONAL.map((item) => (
            <div key={item.name} className="flex flex-col gap-3 py-4 md:flex-row md:items-start md:justify-between">
              <div>
                <p className="text-2xl font-semibold tracking-tight text-[#14312b]">{item.name}</p>
                <p className="text-sm font-semibold text-[#1e6453]">{item.value}</p>
                <p className="mt-1 text-sm text-[#5f7771]">{item.note}</p>
              </div>
              <button
                className="text-sm font-semibold text-[#2d7a3a] hover:text-[#235f2d]"
                onClick={() => onSelectCrop(item.name)}
              >
                View timeline &gt;
              </button>
            </div>
          ))}
        </div>
      </AICard>
    </div>
  );
}
