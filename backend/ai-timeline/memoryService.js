const db = require("../database/db");

function isoDate(input = new Date()) {
    return new Date(input).toISOString().slice(0, 10);
}

function addDays(dateString, days) {
    const base = new Date(`${dateString}T00:00:00`);
    base.setDate(base.getDate() + days);
    return isoDate(base);
}

function safeJson(value, fallback) {
    if (!value) return fallback;
    if (typeof value === "object") return value;
    try {
        return JSON.parse(value);
    } catch {
        return fallback;
    }
}

async function listFarmContexts() {
    if (db.isMemory) {
        return [];
    }

    const result = await db.query(
        `
        SELECT
            u.id AS farmer_id,
            u.name AS farmer_name,
            f.id AS farm_id,
            f.name AS farm_name,
            f.location,
            f.farm_type,
            f.field_area_ha,
            c.id AS crop_id,
            c.crop_name,
            c.sowing_date,
            c.stage,
            c.status,
            sr.id AS soil_report_id,
            sr.ph,
            sr.organic_matter_pct,
            sr.npk_json,
            sr.report_text,
            sr.created_at AS soil_created_at
        FROM farms f
        LEFT JOIN users u ON u.id = f.user_id
        LEFT JOIN LATERAL (
            SELECT *
            FROM crops c
            WHERE c.farm_id = f.id
            ORDER BY CASE WHEN c.status = 'active' THEN 0 ELSE 1 END, c.created_at DESC
            LIMIT 1
        ) c ON true
        LEFT JOIN LATERAL (
            SELECT *
            FROM soil_reports sr
            WHERE sr.farm_id = f.id
            ORDER BY sr.created_at DESC
            LIMIT 1
        ) sr ON true
        ORDER BY f.created_at ASC
        `
    );

    return result.rows.map((row) => ({
        farmerId: row.farmer_id || null,
        farmerName: row.farmer_name || "Farmer",
        farmId: row.farm_id,
        farmName: row.farm_name,
        location: row.location || "Unknown",
        farmType: row.farm_type || "field",
        fieldAreaHa: row.field_area_ha || null,
        crop: row.crop_id
            ? {
                  id: row.crop_id,
                  cropName: row.crop_name,
                  sowingDate: row.sowing_date,
                  stage: row.stage,
                  status: row.status,
              }
            : null,
        soilReport: row.soil_report_id
            ? {
                  id: row.soil_report_id,
                  ph: row.ph,
                  organicMatterPct: row.organic_matter_pct,
                  npkJson: safeJson(row.npk_json, {}),
                  reportText: row.report_text,
                  createdAt: row.soil_created_at,
              }
            : null,
    }));
}

async function getFarmContext(farmerId) {
    if (!farmerId) {
        throw new Error("Farm ID is required. No test/demo data available.");
    }

    const contexts = await listFarmContexts();
    return (
        contexts.find((item) => String(item.farmerId || "") === String(farmerId)) ||
        contexts.find((item) => String(item.farmId || "") === String(farmerId)) ||
        null
    );
}

async function getPreviousTimeline(farmerId, dateString) {
    if (db.isMemory) {
        return db
            .getMemoryTimelines()
            .find(
                (item) =>
                    String(item.farmer_id || "") === String(farmerId || "") &&
                    item.date < dateString
            ) || null;
    }

    const result = await db.query(
        `
        SELECT id, farmer_id, date, timeline_json, created_at
        FROM farm_timelines
        WHERE ($1::uuid IS NULL OR farmer_id = $1::uuid)
          AND date < $2::date
        ORDER BY date DESC, created_at DESC
        LIMIT 1
        `,
        [farmerId || null, dateString]
    );
    return result.rows[0] || null;
}

async function getTimelineByDate(farmerId, dateString) {
    if (db.isMemory) {
        return db
            .getMemoryTimelines()
            .find(
                (item) =>
                    String(item.farmer_id || "") === String(farmerId || "") &&
                    item.date === dateString
            ) || null;
    }

    const result = await db.query(
        `
        SELECT id, farmer_id, date, timeline_json, created_at
        FROM farm_timelines
        WHERE ($1::uuid IS NULL OR farmer_id = $1::uuid)
          AND date = $2::date
        ORDER BY created_at DESC
        LIMIT 1
        `,
        [farmerId || null, dateString]
    );
    return result.rows[0] || null;
}

async function listTimelinesForRange(farmerId, startDate, endDate) {
    if (db.isMemory) {
        return db
            .getMemoryTimelines()
            .filter(
                (item) =>
                    String(item.farmer_id || "") === String(farmerId || "") &&
                    item.date >= startDate &&
                    item.date <= endDate
            )
            .sort((a, b) => a.date.localeCompare(b.date));
    }

    const result = await db.query(
        `
        SELECT id, farmer_id, date, timeline_json, created_at
        FROM farm_timelines
        WHERE ($1::uuid IS NULL OR farmer_id = $1::uuid)
          AND date BETWEEN $2::date AND $3::date
        ORDER BY date ASC, created_at DESC
        `,
        [farmerId || null, startDate, endDate]
    );
    return result.rows;
}

async function getYesterdayTaskReview(farmerId, dateString) {
    const previous = await getPreviousTimeline(farmerId, dateString);
    const timeline = safeJson(previous?.timeline_json, null);
    const tasks = Array.isArray(timeline?.tasks) ? timeline.tasks : [];
    const completed = tasks.filter((task) => task.completed).length;

    return {
        date: previous?.date || null,
        completedCount: completed,
        pendingCount: Math.max(tasks.length - completed, 0),
        completedTitles: tasks.filter((task) => task.completed).map((task) => task.title),
        pendingTitles: tasks.filter((task) => !task.completed).map((task) => task.title),
    };
}

async function saveTimeline(farmerId, dateString, timelineJson) {
    if (db.isMemory) {
        return db.memoryAddTimeline({
            farmer_id: farmerId || null,
            date: dateString,
            timeline_json: timelineJson,
        });
    }

    const result = await db.query(
        `
        INSERT INTO farm_timelines (farmer_id, date, timeline_json)
        VALUES ($1::uuid, $2::date, $3::jsonb)
        RETURNING id, farmer_id, date, timeline_json, created_at
        `,
        [farmerId || null, dateString, JSON.stringify(timelineJson)]
    );
    return result.rows[0];
}

async function replaceTimelineRecord(recordId, farmerId, dateString, timelineJson) {
    if (db.isMemory) {
        return db.memoryAddTimeline({
            id: recordId,
            farmer_id: farmerId || null,
            date: dateString,
            timeline_json: timelineJson,
        });
    }

    const result = await db.query(
        `
        UPDATE farm_timelines
        SET timeline_json = $2::jsonb
        WHERE id = $1::uuid
        RETURNING id, farmer_id, date, timeline_json, created_at
        `,
        [recordId, JSON.stringify(timelineJson)]
    );
    return result.rows[0] || null;
}

async function upsertTimeline(farmerId, dateString, timelineJson) {
    const existing = await getTimelineByDate(farmerId, dateString);
    if (existing) {
        return replaceTimelineRecord(existing.id, farmerId, dateString, timelineJson);
    }
    return saveTimeline(farmerId, dateString, timelineJson);
}

async function updateTaskCompletion(farmerId, dateString, taskIndex, completed) {
    const record = await getTimelineByDate(farmerId, dateString);
    if (!record) return null;
    const timeline = safeJson(record.timeline_json, {});
    const tasks = Array.isArray(timeline.tasks) ? [...timeline.tasks] : [];
    if (!tasks[taskIndex]) return null;
    tasks[taskIndex] = { ...tasks[taskIndex], completed: Boolean(completed) };
    timeline.tasks = tasks;
    return replaceTimelineRecord(record.id, farmerId, dateString, timeline);
}

module.exports = {
    isoDate,
    addDays,
    listFarmContexts,
    getFarmContext,
    getPreviousTimeline,
    getTimelineByDate,
    listTimelinesForRange,
    getYesterdayTaskReview,
    saveTimeline,
    upsertTimeline,
    updateTaskCompletion,
};
