import React from "react";
import { AICard, PageSectionHeader, StatusIndicatorBadge } from "../components/system/FarmDesignSystem.jsx";
import { useGlobalFarm } from "../context/GlobalFarmContext.jsx";

function formatInr(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

export default function FarmSummaryPage() {
  const {
    user,
    location,
    crop,
    soilData,
    timeline,
    diseaseData,
    weather,
    cksScore,
    alerts,
    aiConversation,
    loadDemoData,
  } = useGlobalFarm();

  return (
    <div className="space-y-6">
      <section className="agri-hero px-6 py-8 md:px-8">
        <PageSectionHeader
          eyebrow="Farm OS Summary"
          title="Unified Farm Lifecycle Summary"
          description="All modules merged into one continuous intelligence view."
        />
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <AICard className="p-6">
          <h3 className="text-2xl font-semibold text-[#14312b]">Farm Lifecycle</h3>
          <p className="mt-3 text-sm text-[#58706a]">Farmer: {user?.name || "Farmer"}</p>
          <p className="text-sm text-[#58706a]">Location: {location?.location_name || "Unknown"}</p>
          <p className="text-sm text-[#58706a]">Crop: {crop || "Not selected"}</p>
          <p className="mt-2 text-sm text-[#58706a]">Soil: {soilData?.recommendation || "Awaiting soil intelligence"}</p>
          <p className="text-sm text-[#58706a]">Timeline tasks: {(timeline?.tasks || []).length}</p>
          <p className="text-sm text-[#58706a]">Disease status: {diseaseData?.disease || diseaseData?.healthStatus || "No active diagnosis"}</p>
        </AICard>

        <AICard className="p-6" accent="blue">
          <h3 className="text-2xl font-semibold text-[#14312b]">AI Insights</h3>
          <p className="mt-3 text-sm text-[#58706a]">Weather: {weather?.weatherSummary || "No weather snapshot"}</p>
          <p className="text-sm text-[#58706a]">Irrigation intelligence: {weather?.irrigationAdvice || "No irrigation advisory yet"}</p>
          <p className="text-sm text-[#58706a]">Expected revenue: {formatInr(cksScore?.yearlyRevenue)}</p>
          <p className="text-sm text-[#58706a]">Sustainability score: {cksScore?.score ?? 0}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <StatusIndicatorBadge tone="healthy">Continuous Workflow Active</StatusIndicatorBadge>
            <StatusIndicatorBadge tone="info">Fail-safe Mode Enabled</StatusIndicatorBadge>
          </div>
        </AICard>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <AICard className="p-6">
          <h3 className="text-xl font-semibold text-[#14312b]">Recent Alerts</h3>
          <div className="mt-3 space-y-2 text-sm text-[#58706a]">
            {(alerts || []).slice(0, 5).map((a) => (
              <p key={a.id || `${a.message}-${a.at}`}>- {a.message}</p>
            ))}
            {!alerts?.length ? <p>- No active alerts.</p> : null}
          </div>
        </AICard>
        <AICard className="p-6">
          <h3 className="text-xl font-semibold text-[#14312b]">AI Conversation Context</h3>
          <div className="mt-3 space-y-2 text-sm text-[#58706a]">
            {(aiConversation || []).slice(-5).map((item, idx) => (
              <p key={`${item.at}-${idx}`}>
                [{item.role}] {item.text}
              </p>
            ))}
            {!aiConversation?.length ? <p>No conversation captured yet.</p> : null}
          </div>
        </AICard>
      </section>
    </div>
  );
}
