import React, { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AICard, ActionButton, PageSectionHeader, StatusIndicatorBadge } from "../components/system/FarmDesignSystem";
import { useFarmer } from "../context/FarmerContext";
import { useGlobalFarm } from "../context/GlobalFarmContext";
import { cksService } from "../services/cksService";
import SpeakButton from "../components/SpeakButton.jsx";
import { useVoice } from "../lib/VoiceContext.jsx";

function fallbackCalculate(input) {
  const farmSize = Number(input.farmSize || 5);
  const organicAdoption = Number(input.organicAdoption || 35);
  const irrigationEfficiency = Number(input.irrigationEfficiency || 55);
  const soilHealth = Number(input.soilHealth || 62);
  const waterUsage = Number(input.waterUsage || 55);
  const fertilizerUsage = Number(input.fertilizerUsage || 60);
  const cropDiversity = Number(input.cropDiversity || 48);
  const aiFollowRate = Number(input.aiFollowRate || 58);
  const marketCarbonPrice = Number(input.marketCarbonPrice || 34);
  const commissionPct = Number(input.commissionPct || 15);

  const scoreRaw =
    cropDiversity * 0.14 +
    (100 - waterUsage) * 0.16 +
    (100 - fertilizerUsage) * 0.14 +
    organicAdoption * 0.16 +
    soilHealth * 0.16 +
    aiFollowRate * 0.12 +
    irrigationEfficiency * 0.12;
  const score = Math.max(0, Math.min(100, Math.round(scoreRaw)));
  const carbonSaved = Number((farmSize * (0.12 + organicAdoption * 0.003 + irrigationEfficiency * 0.0018 + score * 0.0014)).toFixed(2));
  const estimatedCredits = Number(carbonSaved.toFixed(2));
  const gross = carbonSaved * marketCarbonPrice * 1000;
  const yearlyRevenue = Math.round(gross * (1 - commissionPct / 100));
  const eligibilityLevel = score < 40 ? "Needs Improvement" : score < 70 ? "Developing Farm" : score < 90 ? "Sustainable Farm" : "Climate Champion";
  const fiveYearIncome = [1, 2, 3, 4, 5].map((year) => ({ year, income: Math.round(yearlyRevenue * Math.pow(1.11, year - 1)) }));

  return {
    score,
    carbonSaved,
    estimatedCredits,
    yearlyRevenue,
    eligibilityLevel,
    platformFeePct: commissionPct,
    marketCarbonPrice,
    normalized: { farmSize, organicAdoption, irrigationEfficiency, soilHealth, waterUsage, fertilizerUsage, cropDiversity, aiFollowRate },
    climateAsset: score >= 70,
    subsidy: [
      { key: "pm_kisan", title: "PM-Kisan", probability: 72, improvements: "Keep Aadhaar and bank details active.", link: "https://pmkisan.gov.in/" },
      { key: "soil_health_card", title: "Soil Health Card", probability: 78, improvements: "Upload latest soil report and nutrient plan.", link: "https://soilhealth.dac.gov.in/" },
      { key: "crop_insurance", title: "Crop Insurance", probability: 67, improvements: "Enroll before sowing date and keep crop records.", link: "https://www.pmfby.gov.in/" },
      { key: "sustainable_agri_mission", title: "Sustainable Agriculture Mission", probability: 70, improvements: "Increase organic area and drip irrigation coverage.", link: "https://nmsa.dac.gov.in/" },
    ],
    esg: {
      farmSustainabilityIndex: score,
      riskScore: Math.max(8, 100 - Math.round(score * 0.72)),
      insuranceConfidence: Math.min(96, 45 + Math.round(score * 0.5)),
      loanApprovalConfidence: Math.min(97, 40 + Math.round(score * 0.52)),
      enterpriseSignals: {
        banks: Math.min(99, Math.round(48 + score * 0.45)),
        insuranceCompanies: Math.min(99, Math.round(44 + score * 0.5)),
        agriStartups: Math.min(99, Math.round(52 + score * 0.42)),
      },
      fiveYearIncome,
      aiRecommendations: [
        "Reduce nitrogen fertilizer by 10% and monitor leaf color every 5 days.",
        "Adopt drip irrigation in one high-water plot this month.",
        "Add cover crops after harvest to improve soil carbon and premium pricing.",
      ],
      policyLinks: [
        { title: "PM-Kisan", url: "https://pmkisan.gov.in/" },
        { title: "Soil Health Card", url: "https://soilhealth.dac.gov.in/" },
        { title: "PMFBY Crop Insurance", url: "https://www.pmfby.gov.in/" },
      ],
    },
  };
}

function badgeTone(level) {
  if (level === "Climate Champion") return "healthy";
  if (level === "Sustainable Farm") return "healthy";
  if (level === "Developing Farm") return "warning";
  return "danger";
}

export default function CKSDashboardPage() {
  const { t } = useTranslation();
  const { farmerCtx } = useFarmer();
  const { setCksScore, addAlert } = useGlobalFarm();
  const { speak } = useVoice();

  const [inputs, setInputs] = useState({
    farmSize: 5,
    organicAdoption: 35,
    irrigationEfficiency: 55,
    soilHealth: 62,
    waterUsage: 55,
    fertilizerUsage: 60,
    cropDiversity: 48,
    aiFollowRate: 58,
    marketCarbonPrice: 34,
    commissionPct: 15,
    cropType: "Mixed",
  });
  const [loading, setLoading] = useState(true);
  const [narrationOn, setNarrationOn] = useState(true);
  const [esgMode, setEsgMode] = useState("individual");
  const [result, setResult] = useState(() => fallbackCalculate({}));
  const [displayScore, setDisplayScore] = useState(0);
  const [displayIncome, setDisplayIncome] = useState(0);
  const [scoreGlow, setScoreGlow] = useState(false);
  const lastScoreRef = useRef(0);
  const firstNarrationRef = useRef(false);

  const safeName = farmerCtx?.name || "Farmer";
  const bannerText = result.climateAsset
    ? "Your Farm is Now a Climate Asset"
    : "Your Farm is Building Climate Asset Value";

  const onChangeNumber = (key) => (e) => {
    const value = Number(e.target.value);
    setInputs((prev) => ({ ...prev, [key]: Number.isFinite(value) ? value : prev[key] }));
  };

  const runCalculations = async (nextInputs) => {
    setLoading(true);
    try {
      const scoreRes = await cksService.calculateCarbon(nextInputs);
      const subsidyRes = await cksService.getSubsidyMatch(nextInputs);
      const esgRes = await cksService.getEsgReport(nextInputs);
      const merged = {
        ...(scoreRes?.data || fallbackCalculate(nextInputs)),
        subsidy: subsidyRes?.data || fallbackCalculate(nextInputs).subsidy,
        esg: esgRes?.data || fallbackCalculate(nextInputs).esg,
      };
      setResult(merged);
      setCksScore(merged);
      addAlert("CKS dashboard updated with latest sustainability intelligence.", "success", "cks");
    } catch {
      const fallback = fallbackCalculate(nextInputs);
      setResult(fallback);
      setCksScore(fallback);
      addAlert("Running in resilient demo mode. Calculations are still available.", "info", "cks");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const boot = async () => {
      setLoading(true);
      try {
        const base = await cksService.getScore();
        const mergedInputs = {
          ...inputs,
          ...(base?.data?.normalized || {}),
        };
        setInputs(mergedInputs);
        const scoreRes = await cksService.calculateCarbon(mergedInputs);
        const subsidyRes = await cksService.getSubsidyMatch(mergedInputs);
        const esgRes = await cksService.getEsgReport(mergedInputs);
        const merged = {
          ...(scoreRes?.data || base?.data || fallbackCalculate(mergedInputs)),
          subsidy: subsidyRes?.data || base?.data?.subsidy || fallbackCalculate(mergedInputs).subsidy,
          esg: esgRes?.data || base?.data?.esg || fallbackCalculate(mergedInputs).esg,
        };
        setResult(merged);
        setCksScore(merged);
      } catch {
        const fallback = fallbackCalculate(inputs);
        setResult(fallback);
        setCksScore(fallback);
      } finally {
        setLoading(false);
      }
    };
    boot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const timeout = setTimeout(() => runCalculations(inputs), 450);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inputs.farmSize, inputs.organicAdoption, inputs.irrigationEfficiency]);

  useEffect(() => {
    const target = Number(result?.score || 0);
    const start = displayScore;
    const delta = target - start;
    let frame = 0;
    const total = 20;
    const timer = setInterval(() => {
      frame += 1;
      const next = Math.round(start + (delta * frame) / total);
      setDisplayScore(next);
      if (frame >= total) clearInterval(timer);
    }, 22);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result?.score]);

  useEffect(() => {
    const target = Number(result?.yearlyRevenue || 0);
    const start = displayIncome;
    const delta = target - start;
    let frame = 0;
    const total = 24;
    const timer = setInterval(() => {
      frame += 1;
      const next = Math.round(start + (delta * frame) / total);
      setDisplayIncome(next);
      if (frame >= total) clearInterval(timer);
    }, 20);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result?.yearlyRevenue]);

  useEffect(() => {
    const current = Number(result?.score || 0);
    if (!lastScoreRef.current) {
      lastScoreRef.current = current;
      return;
    }
    if (current > lastScoreRef.current) {
      setScoreGlow(true);
      if (narrationOn) speak(`Great update. Your sustainability score improved to ${current}.`);
      setTimeout(() => setScoreGlow(false), 1600);
    }
    lastScoreRef.current = current;
  }, [result?.score, narrationOn, speak]);

  useEffect(() => {
    if (firstNarrationRef.current || !narrationOn || loading) return;
    firstNarrationRef.current = true;
    speak(`Welcome to your Carbon Revenue Dashboard. ${safeName}, your farm sustainability score is ${result.score}.`);
  }, [loading, narrationOn, result.score, safeName, speak]);

  const scoreRingStyle = useMemo(() => {
    const pct = Math.max(0, Math.min(100, displayScore));
    return { background: `conic-gradient(#2d7a3a ${pct * 3.6}deg, #e7eee9 0deg)` };
  }, [displayScore]);

  const subsidyCards = result?.subsidy || [];
  const esg = result?.esg || {};
  const fiveYear = esg?.fiveYearIncome || [];
  const enterpriseSignals = esg?.enterpriseSignals || {};
  const aiRecommendations = esg?.aiRecommendations || [];
  const revenueEco = Math.round((result?.yearlyRevenue || 0) * 1.18);
  const revenueNormal = Math.round((result?.yearlyRevenue || 0) * 0.92);

  return (
    <div className="space-y-6">
      <section className="agri-hero agri-mesh px-6 py-8 md:px-8">
        <div className="relative overflow-hidden rounded-[28px] border border-[#dce8e1] bg-white/70 p-6">
          <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-[#8dc8a4]/30 blur-2xl" />
          <div className="absolute -left-6 bottom-0 h-20 w-20 rounded-full bg-[#8bbad3]/30 blur-2xl" />
          <span className="absolute right-10 top-3 text-xl opacity-70 animate-bounce">🌿</span>
          <span className="absolute right-24 top-10 text-lg opacity-60 animate-pulse">💧</span>
          <span className="absolute left-8 top-4 text-lg opacity-60 animate-pulse">🌍</span>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <PageSectionHeader
                eyebrow={t("cks.eyebrow", { defaultValue: "Carbon Knowledge Score" })}
                title="CKS & Revenue Intelligence Dashboard"
                description="AI sustainability score + carbon revenue + subsidy + marketplace + ESG in one farmer-friendly flow."
              />
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <StatusIndicatorBadge tone={badgeTone(result.eligibilityLevel)}>{result.eligibilityLevel}</StatusIndicatorBadge>
                <StatusIndicatorBadge tone={result.climateAsset ? "healthy" : "warning"}>{bannerText}</StatusIndicatorBadge>
                <SpeakButton
                  text={`Welcome to your Carbon Revenue Dashboard. Your farm sustainability score is ${result.score}.`}
                  variant="compact"
                />
                <button
                  onClick={() => setNarrationOn((v) => !v)}
                  className="rounded-full border border-[#d6e3da] bg-white px-3 py-2 text-xs font-semibold text-[#2f4d45]"
                >
                  Auto Narration: {narrationOn ? "On" : "Off"}
                </button>
              </div>
            </div>

            <div className={`relative flex h-36 w-36 items-center justify-center rounded-full ${scoreGlow ? "shadow-[0_0_35px_rgba(45,122,58,0.35)]" : ""}`} style={scoreRingStyle}>
              <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full bg-white">
                <p className="text-3xl font-semibold text-[#14312b]">{displayScore}</p>
                <p className="text-xs text-[#5f7771]">CKS Score</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <AICard className="p-6" accent="blue">
        <PageSectionHeader
          eyebrow="1. Carbon Credit Revenue"
          title="Carbon Credit Income Calculator"
          description="Adjust farm profile. Earnings and carbon outcomes update automatically."
        />
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl bg-[#f7faf8] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6f857f]">Farm Size</p>
            <p className="mt-1 text-xl font-semibold text-[#14312b]">{inputs.farmSize} acres</p>
            <input type="range" min="1" max="50" value={inputs.farmSize} onChange={onChangeNumber("farmSize")} className="mt-3 w-full" />
          </div>
          <div className="rounded-2xl bg-[#f7faf8] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6f857f]">Organic Adoption</p>
            <p className="mt-1 text-xl font-semibold text-[#14312b]">{inputs.organicAdoption}%</p>
            <input type="range" min="0" max="100" value={inputs.organicAdoption} onChange={onChangeNumber("organicAdoption")} className="mt-3 w-full" />
          </div>
          <div className="rounded-2xl bg-[#f7faf8] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6f857f]">Irrigation Efficiency</p>
            <p className="mt-1 text-xl font-semibold text-[#14312b]">{inputs.irrigationEfficiency}%</p>
            <input type="range" min="0" max="100" value={inputs.irrigationEfficiency} onChange={onChangeNumber("irrigationEfficiency")} className="mt-3 w-full" />
          </div>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl bg-[#ecf6ef] p-4">
            <p className="text-sm text-[#5f7771]">Estimated CO2 saved</p>
            <p className="text-2xl font-semibold text-[#14312b]">{result.carbonSaved} tons</p>
          </div>
          <div className="rounded-2xl bg-[#eef6fb] p-4">
            <p className="text-sm text-[#5f7771]">Carbon credits earned</p>
            <p className="text-2xl font-semibold text-[#14312b]">{result.estimatedCredits}</p>
          </div>
          <div className="rounded-2xl bg-[#fff7ef] p-4">
            <p className="text-sm text-[#5f7771]">Projected yearly income</p>
            <p className="text-2xl font-semibold text-[#14312b]">Rs{displayIncome.toLocaleString()}</p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <StatusIndicatorBadge tone="info">Buyers: Microsoft</StatusIndicatorBadge>
          <StatusIndicatorBadge tone="info">Buyers: Google</StatusIndicatorBadge>
          <StatusIndicatorBadge tone="info">Buyers: Tesla</StatusIndicatorBadge>
          <StatusIndicatorBadge tone="warning">Platform Fee: {result.platformFeePct || inputs.commissionPct}%</StatusIndicatorBadge>
        </div>
      </AICard>

      <AICard className="p-6">
        <PageSectionHeader
          eyebrow="2. Government Subsidy Matching"
          title="AI Eligibility Check"
          description="Match score and farm profile with subsidy opportunities."
        />
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {subsidyCards.map((item) => (
            <div key={item.key} className="rounded-2xl border border-[#e2ebe4] bg-[#f9fcfa] p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-lg font-semibold text-[#14312b]">{item.title}</p>
                <StatusIndicatorBadge tone={item.probability >= 75 ? "healthy" : item.probability >= 55 ? "warning" : "danger"}>
                  {item.probability}%
                </StatusIndicatorBadge>
              </div>
              <p className="mt-2 text-sm text-[#58706a]">{item.improvements}</p>
              <a href={item.link} target="_blank" rel="noreferrer" className="mt-3 inline-flex text-sm font-semibold text-[#2d7a3a] underline">
                Apply 
              </a>
            </div>
          ))}
        </div>
      </AICard>

      <AICard className="p-6" accent="amber">
        <PageSectionHeader
          eyebrow="3. Eco Marketplace Premium"
          title="Eco Certification Revenue Impact"
          description="Higher score unlocks premium sustainable market positioning."
        />
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <StatusIndicatorBadge tone={result.score > 70 ? "healthy" : "warning"}>
            {result.score > 70 ? "ECO CERTIFIED FARM" : "ECO CERTIFICATION IN PROGRESS"}
          </StatusIndicatorBadge>
          <StatusIndicatorBadge tone="info">Buyer Trust Badge</StatusIndicatorBadge>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl bg-[#f7faf8] p-4">
            <p className="text-sm text-[#5f7771]">Normal Market (estimated)</p>
            <p className="text-2xl font-semibold text-[#14312b]">Rs{revenueNormal.toLocaleString()}</p>
          </div>
          <div className="rounded-2xl bg-[#ecf6ef] p-4">
            <p className="text-sm text-[#5f7771]">Eco Market Premium (estimated)</p>
            <p className="text-2xl font-semibold text-[#14312b]">Rs{revenueEco.toLocaleString()}</p>
          </div>
        </div>
      </AICard>

      <AICard className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <PageSectionHeader
            eyebrow="4. ESG Data Intelligence"
            title="Farm Analytics for B2B and Farmer View"
            description="Sustainability and risk intelligence for banks, insurers, and agritech buyers."
          />
          <div className="rounded-full bg-[#eef4f0] p-1">
            <button onClick={() => setEsgMode("individual")} className={`rounded-full px-3 py-1 text-xs font-semibold ${esgMode === "individual" ? "bg-white text-[#14312b]" : "text-[#5f7771]"}`}>Individual View</button>
            <button onClick={() => setEsgMode("enterprise")} className={`rounded-full px-3 py-1 text-xs font-semibold ${esgMode === "enterprise" ? "bg-white text-[#14312b]" : "text-[#5f7771]"}`}>Enterprise View</button>
          </div>
        </div>

        {esgMode === "individual" ? (
          <div className="mt-4 grid gap-4 md:grid-cols-4">
            <div className="rounded-2xl bg-[#f7faf8] p-4"><p className="text-xs text-[#5f7771]">Farm Sustainability Index</p><p className="text-2xl font-semibold text-[#14312b]">{esg.farmSustainabilityIndex ?? result.score}</p></div>
            <div className="rounded-2xl bg-[#fff7ef] p-4"><p className="text-xs text-[#5f7771]">Risk Score</p><p className="text-2xl font-semibold text-[#14312b]">{esg.riskScore ?? "--"}</p></div>
            <div className="rounded-2xl bg-[#eef6fb] p-4"><p className="text-xs text-[#5f7771]">Insurance Confidence</p><p className="text-2xl font-semibold text-[#14312b]">{esg.insuranceConfidence ?? "--"}%</p></div>
            <div className="rounded-2xl bg-[#ecf6ef] p-4"><p className="text-xs text-[#5f7771]">Loan Approval Confidence</p><p className="text-2xl font-semibold text-[#14312b]">{esg.loanApprovalConfidence ?? "--"}%</p></div>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl bg-[#f7faf8] p-4"><p className="text-sm text-[#5f7771]">Banks Signal</p><p className="text-2xl font-semibold text-[#14312b]">{enterpriseSignals.banks ?? "--"}%</p></div>
            <div className="rounded-2xl bg-[#f7faf8] p-4"><p className="text-sm text-[#5f7771]">Insurance Signal</p><p className="text-2xl font-semibold text-[#14312b]">{enterpriseSignals.insuranceCompanies ?? "--"}%</p></div>
            <div className="rounded-2xl bg-[#f7faf8] p-4"><p className="text-sm text-[#5f7771]">Agri Startup Signal</p><p className="text-2xl font-semibold text-[#14312b]">{enterpriseSignals.agriStartups ?? "--"}%</p></div>
          </div>
        )}
      </AICard>

      <AICard className="p-6" accent="blue">
        <PageSectionHeader
          eyebrow="5. AI Recommendation Engine"
          title="Actions to Increase Your Income"
          description="Checklist generated from ESG and CKS profile."
        />
        <div className="mt-4 grid gap-3">
          {aiRecommendations.map((item) => (
            <label key={item} className="flex items-start gap-3 rounded-2xl bg-[#f7faf8] p-4">
              <input type="checkbox" className="mt-1 h-4 w-4 rounded border-[#c9d9d0] accent-[#2d7a3a]" />
              <span className="text-sm text-[#58706a]">{item}</span>
            </label>
          ))}
        </div>
      </AICard>

      <AICard className="p-6">
        <PageSectionHeader
          eyebrow="6. Five-Year Projection"
          title="Projected Sustainability Income"
          description="Your 5-year trajectory if current practices continue."
        />
        <div className="mt-4 grid gap-3 md:grid-cols-5">
          {fiveYear.map((row) => {
            const maxIncome = Math.max(...fiveYear.map((x) => x.income), 1);
            const height = Math.max(18, Math.round((row.income / maxIncome) * 120));
            return (
              <div key={row.year} className="rounded-2xl bg-[#f7faf8] p-3">
                <div className="flex h-32 items-end">
                  <div className="w-full rounded-lg bg-[#2d7a3a]" style={{ height: `${height}px` }} />
                </div>
                <p className="mt-2 text-xs text-[#5f7771]">Year {row.year}</p>
                <p className="text-sm font-semibold text-[#14312b]">Rs{row.income.toLocaleString()}</p>
              </div>
            );
          })}
        </div>
        <div className="mt-4 flex gap-3">
          <ActionButton onClick={() => runCalculations(inputs)} disabled={loading}>
            {loading ? "Refreshing..." : "Refresh Intelligence"}
          </ActionButton>
          <SpeakButton
            text={`Your farm score is ${result.score}. Carbon saved is ${result.carbonSaved} tons. Estimated yearly income is rupees ${displayIncome}.`}
            variant="compact"
          />
        </div>
      </AICard>

      {loading ? (
        <AICard className="p-5">
          <div className="space-y-2 animate-pulse">
            <div className="h-4 w-2/3 rounded bg-[#e9efeb]" />
            <div className="h-4 w-1/2 rounded bg-[#e9efeb]" />
          </div>
        </AICard>
      ) : null}
    </div>
  );
}
