const express = require("express");
const jwt = require("jsonwebtoken");
const db = require("../../database/db");
const { askAgriMind } = require("../../services/geminiService");
const { calculateCKS, subsidyMatcher, buildEsgReport } = require("../../server/services/cksService");

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key";
const DEMO_MODE = String(process.env.DEMO_MODE || "").toLowerCase() === "true";

function getUserId(req) {
  const auth = req.headers.authorization || "";
  if (!auth.startsWith("Bearer ")) return DEMO_MODE ? "demo-user" : null;
  const token = auth.slice("Bearer ".length);
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    return decoded?.userId || null;
  } catch {
    return DEMO_MODE ? "demo-user" : null;
  }
}

async function readLatestCks(userId) {
  if (!userId || db.isMemory) return null;
  try {
    const result = await db.query(
      `SELECT * FROM cks_data WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1`,
      [userId],
    );
    return result.rows?.[0] || null;
  } catch {
    return null;
  }
}

async function upsertCks(userId, input, computed, subsidy) {
  if (!userId || db.isMemory) return;
  try {
    await db.query(
      `INSERT INTO cks_data (
         user_id, farm_size, crop_type, soil_health, water_usage, fertilizer_use,
         carbon_saved, cks_score, yearly_revenue, subsidy_eligibility, created_at
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,NOW())`,
      [
        userId,
        computed.normalized.farmSize,
        input.cropType || "Mixed",
        computed.normalized.soilHealth,
        computed.normalized.waterUsage,
        computed.normalized.fertilizerUsage,
        computed.carbonSaved,
        computed.score,
        computed.yearlyRevenue,
        JSON.stringify(subsidy),
      ],
    );
  } catch (err) {
    console.warn("[CKS] Save skipped:", err.message);
  }
}

function defaultInputFromUser(user) {
  return {
    farmSize: 5,
    cropType: "Mixed",
    soilHealth: 62,
    waterUsage: 55,
    fertilizerUsage: 60,
    organicPractices: 35,
    organicAdoption: 35,
    cropDiversity: 45,
    aiFollowRate: 58,
    irrigationEfficiency: 52,
    farmerName: user?.name || "Farmer",
    district: user?.location_name || "Unknown",
  };
}

router.get("/cks-score", async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ error: true, message: "Unauthorized" });

    const latest = await readLatestCks(userId);
    const modelInput = latest
      ? {
          farmSize: latest.farm_size,
          cropType: latest.crop_type,
          soilHealth: latest.soil_health,
          waterUsage: latest.water_usage,
          fertilizerUsage: latest.fertilizer_use,
          organicPractices: 45,
          organicAdoption: 45,
          cropDiversity: 50,
          aiFollowRate: 60,
          irrigationEfficiency: 58,
        }
      : defaultInputFromUser(null);

    const cks = calculateCKS(modelInput);
    const subsidy = subsidyMatcher(modelInput);
    const esg = buildEsgReport(modelInput);

    res.json({
      error: false,
      data: {
        ...cks,
        subsidy,
        esg,
      },
    });
  } catch (err) {
    console.error("[CKS:/cks-score]", err.message);
    const cks = calculateCKS(defaultInputFromUser(null));
    res.json({ error: false, fallback: true, data: { ...cks, subsidy: subsidyMatcher({}), esg: buildEsgReport({}) } });
  }
});

router.post("/calculate-carbon", async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ error: true, message: "Unauthorized" });

    const input = req.body || {};
    const cks = calculateCKS(input);
    const subsidy = subsidyMatcher(input);
    await upsertCks(userId, input, cks, subsidy);

    res.json({
      error: false,
      data: {
        ...cks,
        subsidy,
        climateAsset: cks.score >= 70,
      },
    });
  } catch (err) {
    console.error("[CKS:/calculate-carbon]", err.message);
    const cks = calculateCKS(req.body || {});
    res.json({ error: false, fallback: true, data: { ...cks, subsidy: subsidyMatcher(req.body || {}) } });
  }
});

router.get("/subsidy-match", async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ error: true, message: "Unauthorized" });
    const farmSize = Number(req.query.farmSize || 5);
    const organicAdoption = Number(req.query.organicAdoption || 35);
    const irrigationEfficiency = Number(req.query.irrigationEfficiency || 55);
    const input = { farmSize, organicAdoption, irrigationEfficiency };
    const subsidy = subsidyMatcher(input);
    res.json({ error: false, data: subsidy });
  } catch (err) {
    console.error("[CKS:/subsidy-match]", err.message);
    res.json({ error: false, fallback: true, data: subsidyMatcher({}) });
  }
});

router.get("/esg-report", async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ error: true, message: "Unauthorized" });

    const farmSize = Number(req.query.farmSize || 5);
    const organicAdoption = Number(req.query.organicAdoption || 35);
    const irrigationEfficiency = Number(req.query.irrigationEfficiency || 55);
    const input = { farmSize, organicAdoption, irrigationEfficiency };
    const esg = buildEsgReport(input);

    let aiRecommendations = [
      "Reduce nitrogen spray by 10% and monitor leaf color every 5 days.",
      "Shift to drip irrigation on the highest water-use plot first.",
      "Add one legume rotation cycle to improve soil carbon and buyer trust.",
    ];
    try {
      const ai = await askAgriMind(
        `Create 3 short actions to increase farmer income through sustainability.
        Respond in simple language.
        Context: ${JSON.stringify(input)} and ESG ${JSON.stringify(esg)}.`,
      );
      if (Array.isArray(ai.actionSteps) && ai.actionSteps.length) {
        aiRecommendations = ai.actionSteps.slice(0, 3);
      }
    } catch {
      // keep fallback recommendations
    }

    const policyLinks = [
      { title: "PM-Kisan", url: "https://pmkisan.gov.in/" },
      { title: "Soil Health Card", url: "https://soilhealth.dac.gov.in/" },
      { title: "PMFBY Crop Insurance", url: "https://www.pmfby.gov.in/" },
      { title: "National Mission for Sustainable Agriculture", url: "https://nmsa.dac.gov.in/" },
      { title: "DA&FW News & Updates", url: "https://agricoop.nic.in/en/news" },
    ];

    res.json({
      error: false,
      data: {
        ...esg,
        aiRecommendations,
        policyLinks,
      },
    });
  } catch (err) {
    console.error("[CKS:/esg-report]", err.message);
    const esg = buildEsgReport({});
    res.json({
      error: false,
      fallback: true,
      data: {
        ...esg,
        aiRecommendations: [
          "Use controlled irrigation during morning windows.",
          "Improve organic residue management for carbon gains.",
          "Follow AI task checklist to unlock higher premium pricing.",
        ],
        policyLinks: [
          { title: "PM-Kisan", url: "https://pmkisan.gov.in/" },
          { title: "Soil Health Card", url: "https://soilhealth.dac.gov.in/" },
          { title: "PMFBY Crop Insurance", url: "https://www.pmfby.gov.in/" },
          { title: "National Mission for Sustainable Agriculture", url: "https://nmsa.dac.gov.in/" },
        ],
      },
    });
  }
});

module.exports = router;
