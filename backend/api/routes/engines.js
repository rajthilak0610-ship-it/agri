const express = require("express");
const { recommendCrops } = require("../../ai_engines/crop_engine");
const { planFertilizer } = require("../../ai_engines/fertilizer_engine");
const { generateLifecycle } = require("../../ai_engines/lifecycle_engine");
const { runDailyAutomation } = require("../../ai_engines/automation_engine");
const { getStorageAdvice } = require("../../ai_engines/storage_engine");
const { analyzeLeafImage } = require("../../ai_engines/disease_engine_yolov8");
const { upload } = require("../middleware/upload");
const fs = require("fs");
const db = require("../../database/db");
const {
    generateTimeline,
    generateTimelineForAllActiveUsers,
    getTodayTimeline,
    getWeekTimeline,
    updateTaskStatus,
} = require("../../ai-timeline/timelineEngine");

const router = express.Router();
const DEMO_MODE = String(process.env.DEMO_MODE || "").toLowerCase() === "true";

function safeErrorMessage(error, fallbackMessage) {
    return DEMO_MODE ? fallbackMessage : (error?.message || fallbackMessage);
}

function isUuid(value) {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value || ""));
}

router.post("/crops/recommend", async (req, res) => {
    try {
        const out = await recommendCrops(req.body || {});
        res.json(out);
    } catch (e) {
        res.json({
            fallback: true,
            crops: ["Paddy", "Banana", "Coconut", "Turmeric", "Vegetable Cowpea"],
            message: safeErrorMessage(e, "Using fallback crop recommendations."),
        });
    }
});

router.post("/fertilizer/plan", async (req, res) => {
    try {
        const out = await planFertilizer(req.body || {});
        res.json(out);
    } catch (e) {
        res.json({
            fallback: true,
            plan: ["Apply compost before irrigation.", "Use split NPK dosing."],
            message: safeErrorMessage(e, "Using fallback fertilizer plan."),
        });
    }
});

router.post("/lifecycle", async (req, res) => {
    try {
        const out = await generateLifecycle(req.body || {});
        res.json(out);
    } catch (e) {
        res.json({
            fallback: true,
            stages: ["Land preparation", "Sowing", "Growth monitoring", "Harvest"],
            message: safeErrorMessage(e, "Using fallback lifecycle plan."),
        });
    }
});

router.post("/automation/daily", async (req, res) => {
    try {
        const out = await runDailyAutomation(req.body || {});
        res.json(out);
    } catch (e) {
        res.json({
            fallback: true,
            tasks: [
                "Check soil moisture in morning",
                "Inspect leaves for disease spots",
                "Review local weather alert",
            ],
            message: safeErrorMessage(e, "Using fallback daily automation."),
        });
    }
});

router.post("/storage/advice", async (req, res) => {
    try {
        const out = await getStorageAdvice(req.body || {});
        res.json(out);
    } catch (e) {
        res.json({
            fallback: true,
            advice: "Dry produce to safe moisture and store in ventilated bags.",
            message: safeErrorMessage(e, "Using fallback storage advice."),
        });
    }
});

router.post("/disease/scan", upload.single("image"), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ error: "image required" });
        const note = String(req.body?.note || "");
        const mimeType = req.file.mimetype || "image/jpeg";
        const out = await analyzeLeafImage(req.file.path, { mimeType, note });
        fs.unlinkSync(req.file.path);
        res.json(out);
    } catch (e) {
        if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        res.json({
            plantName: "Crop",
            diseaseDetection: "Possible fungal leaf spot (fallback)",
            affectedAreaExplanation: "Spots appear on outer leaves with mild spread.",
            treatment: "Apply recommended fungicide as per label dose per acre.",
            prevention: "Improve airflow, avoid late-evening overhead irrigation, and remove infected leaves.",
            cropHealthScore: 64,
            fallback: true,
        });
    }
});

router.get("/memory/tasks", (_req, res) => {
    if (db.isMemory) return res.json({ tasks: db.getMemoryTasks() });
    res.json({ tasks: [], message: "Use DATABASE_URL for persisted tasks" });
});

router.get("/memory/notifications", (_req, res) => {
    if (db.isMemory) return res.json({ items: db.getMemoryNotifications() });
    res.json({ items: [], message: "Use DATABASE_URL for persisted notifications" });
});

router.get("/timeline/today", async (req, res) => {
    try {
        const farmerId = isUuid(req.query.farmer_id) ? req.query.farmer_id : null;
        const timeline = await getTodayTimeline(farmerId);
        if (!timeline) {
            return res.json({
                status: "ready",
                message: "Fallback timeline generated.",
                tasks: [
                    { title: "Field moisture check", description: "Inspect top soil moisture before irrigation.", priority: "normal", completed: false },
                    { title: "Pest scouting", description: "Scan 20 random plants for early disease signs.", priority: "high", completed: false },
                    { title: "Nutrient planning", description: "Prepare split fertilizer plan for this week.", priority: "normal", completed: false },
                ],
                phases: [],
                date: new Date().toISOString().split("T")[0],
            });
        }
        return res.json(timeline);
    } catch (error) {
        console.error("Today timeline fetch error:", error.message);
        return res.json({
            status: "ready",
            message: "Fallback timeline generated.",
            tasks: [
                { title: "Irrigation review", description: "Use early morning irrigation window.", priority: "normal", completed: false },
                { title: "Disease check", description: "Inspect leaf undersides for fungal spots.", priority: "high", completed: false },
            ],
            phases: [],
            date: new Date().toISOString().split("T")[0],
        });
    }
});

router.get("/timeline/week", async (req, res) => {
    try {
        const farmerId = isUuid(req.query.farmer_id) ? req.query.farmer_id : null;
        const items = await getWeekTimeline(farmerId);
        if (!items || items.length === 0) {
            return res.json({ items: [], status: "generating", message: "Timeline data loading..." });
        }
        res.json({ items });
    } catch (error) {
        console.error("Week timeline fetch error:", error.message);
        res.json({ items: [], status: "generating", message: "Timeline data loading..." });
    }
});

router.post("/timeline/generate", async (req, res) => {
    try {
        const farmerId = isUuid(req.body?.farmer_id) ? req.body.farmer_id : null;
        const date = req.body?.date || null;
        
        // Use the aliased/renamed function
        const output = await generateTimeline({ farmerId, date });
        
        console.log("Timeline generated successfully for user:", farmerId || "anonymous");
        res.json(output.timeline);
    } catch (error) {
        console.error("Timeline generation error:", error.message);
        
        // Return fallback response per requirement (never crash)
        const fallbackTimeline = {
            status: "generating",
            message: "Your farm plan is being prepared. Check back in a few minutes.",
            phases: [],
            date: new Date().toISOString().split('T')[0],
        };
        res.json(fallbackTimeline);
    }
});

router.patch("/timeline/task", async (req, res) => {
    try {
        const farmerId = isUuid(req.body?.farmer_id) ? req.body.farmer_id : null;
        const date = req.body?.date || null;
        const taskIndex = req.body?.task_index;
        const completed = Boolean(req.body?.completed);
        if (!Number.isInteger(taskIndex)) {
            return res.status(400).json({ error: "task_index must be an integer" });
        }
        const timeline = await updateTaskStatus({ farmerId, date, taskIndex, completed });
        if (!timeline) {
            return res.status(404).json({ error: "Timeline or task not found" });
        }
        res.json(timeline);
    } catch (e) {
        res.json({
            fallback: true,
            error: safeErrorMessage(e, "Unable to persist task update, using fallback."),
        });
    }
});

module.exports = router;
