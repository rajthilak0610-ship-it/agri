function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function numberOf(input, fallback = 0) {
  const n = Number(input);
  return Number.isFinite(n) ? n : fallback;
}

function normalizeFarmerData(raw = {}) {
  return {
    farmSize: clamp(numberOf(raw.farmSize, 5), 0.5, 200),
    cropDiversity: clamp(numberOf(raw.cropDiversity, 40), 0, 100),
    waterUsage: clamp(numberOf(raw.waterUsage, 55), 0, 100),
    fertilizerUsage: clamp(numberOf(raw.fertilizerUsage, 60), 0, 100),
    organicPractices: clamp(numberOf(raw.organicPractices, raw.organicAdoption ?? 35), 0, 100),
    soilHealth: clamp(numberOf(raw.soilHealth, 62), 0, 100),
    aiFollowRate: clamp(numberOf(raw.aiFollowRate, 58), 0, 100),
    irrigationEfficiency: clamp(numberOf(raw.irrigationEfficiency, 52), 0, 100),
    organicAdoption: clamp(numberOf(raw.organicAdoption, raw.organicPractices ?? 35), 0, 100),
    marketCarbonPrice: clamp(numberOf(raw.marketCarbonPrice, 34), 10, 120),
    commissionPct: clamp(numberOf(raw.commissionPct, 15), 10, 20),
    cropType: String(raw.cropType || "Mixed").trim() || "Mixed",
  };
}

function scoreBadge(score) {
  if (score < 40) return "Needs Improvement";
  if (score < 70) return "Developing Farm";
  if (score < 90) return "Sustainable Farm";
  return "Climate Champion";
}

function calculateCKS(farmerData = {}) {
  const data = normalizeFarmerData(farmerData);

  const weighted =
    data.cropDiversity * 0.14 +
    (100 - data.waterUsage) * 0.16 +
    (100 - data.fertilizerUsage) * 0.14 +
    data.organicPractices * 0.16 +
    data.soilHealth * 0.16 +
    data.aiFollowRate * 0.12 +
    data.irrigationEfficiency * 0.12;

  const score = clamp(Math.round(weighted), 0, 100);

  const carbonBaseTons =
    data.farmSize *
    (0.09 + data.organicAdoption * 0.0032 + data.irrigationEfficiency * 0.0018 + score * 0.0015);
  const carbonSaved = Number(clamp(carbonBaseTons, 0.2, 30).toFixed(2));

  const grossRevenue = carbonSaved * data.marketCarbonPrice * 1000;
  const netRevenue = grossRevenue * (1 - data.commissionPct / 100);

  return {
    score,
    carbonSaved,
    eligibilityLevel: scoreBadge(score),
    estimatedCredits: Number((carbonSaved * 1.0).toFixed(2)),
    yearlyRevenue: Math.round(netRevenue),
    platformFeePct: data.commissionPct,
    marketCarbonPrice: data.marketCarbonPrice,
    normalized: data,
  };
}

function subsidyMatcher(input = {}) {
  const cks = calculateCKS(input);
  const d = cks.normalized;

  const pmKisan = clamp(55 + d.soilHealth * 0.15 + d.aiFollowRate * 0.1, 40, 99);
  const soilHealthCard = clamp(45 + d.soilHealth * 0.35 + d.cropDiversity * 0.1, 35, 99);
  const cropInsurance = clamp(50 + (100 - d.waterUsage) * 0.2 + d.irrigationEfficiency * 0.15, 35, 98);
  const sustainableMission = clamp(35 + d.organicAdoption * 0.35 + cks.score * 0.25, 25, 99);

  return [
    {
      key: "pm_kisan",
      title: "PM-Kisan",
      probability: Math.round(pmKisan),
      improvements: "Keep land records updated and maintain active bank linkage.",
      link: "https://pmkisan.gov.in/",
    },
    {
      key: "soil_health_card",
      title: "Soil Health Card",
      probability: Math.round(soilHealthCard),
      improvements: "Upload latest soil test and schedule nutrient planning update.",
      link: "https://soilhealth.dac.gov.in/",
    },
    {
      key: "crop_insurance",
      title: "Crop Insurance (PMFBY)",
      probability: Math.round(cropInsurance),
      improvements: "Enroll before sowing window and track weather alerts in app.",
      link: "https://www.pmfby.gov.in/",
    },
    {
      key: "sustainable_agri_mission",
      title: "Sustainable Agriculture Mission (NMSA)",
      probability: Math.round(sustainableMission),
      improvements: "Increase organic coverage and adopt efficient micro-irrigation.",
      link: "https://nmsa.dac.gov.in/",
    },
  ];
}

function buildFiveYearIncome(baseRevenue) {
  const start = Math.max(5000, numberOf(baseRevenue, 150000));
  return [1, 2, 3, 4, 5].map((year) => ({
    year,
    income: Math.round(start * Math.pow(1.11, year - 1)),
  }));
}

function buildEsgReport(input = {}) {
  const cks = calculateCKS(input);
  const riskScore = clamp(Math.round(100 - cks.score * 0.72), 8, 86);
  const insuranceConfidence = clamp(Math.round(45 + cks.score * 0.5), 40, 96);
  const loanApprovalConfidence = clamp(Math.round(40 + cks.score * 0.52), 35, 97);

  return {
    farmSustainabilityIndex: cks.score,
    riskScore,
    insuranceConfidence,
    loanApprovalConfidence,
    enterpriseSignals: {
      banks: Math.round((loanApprovalConfidence + insuranceConfidence) / 2),
      insuranceCompanies: insuranceConfidence,
      agriStartups: clamp(Math.round(cks.score + 6), 50, 99),
    },
    fiveYearIncome: buildFiveYearIncome(cks.yearlyRevenue),
  };
}

module.exports = {
  calculateCKS,
  subsidyMatcher,
  buildEsgReport,
};

