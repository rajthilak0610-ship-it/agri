
const fs = require("fs");
const path = require("path");

let pool = null;
let useMemory = true;

const memory = {
    dailyTasks: [],
    notifications: [],
    weatherLogs: [],
    farmTimelines: [],
};

function initDb() {
    const url = process.env.DATABASE_URL;
    if (!url) {
        console.warn("DATABASE_URL not set — using in-memory store for tasks/notifications.");
        return;
    }
    try {
        const { Pool } = require("pg");
        pool = new Pool({ connectionString: url, max: 10 });
        useMemory = false;
        console.log("PostgreSQL pool initialized.");
    } catch (e) {
        console.warn("pg not available or connection failed — using in-memory store.", e.message);
    }
}

async function runSchemaIfNeeded() {
    if (!pool) return;
    const schemaPath = path.join(__dirname, "schema.sql");
    const sql = fs.readFileSync(schemaPath, "utf8");
    await pool.query(sql);
    console.log("PostgreSQL schema ensured from database/schema.sql.");
}

async function query(text, params) {
    if (!pool) throw new Error("Database not configured");
    return pool.query(text, params);
}

function memoryAddTask(row) {
    memory.dailyTasks.push({ ...row, id: row.id || `mem-${Date.now()}`, created_at: new Date().toISOString() });
}

function memoryAddNotification(row) {
    memory.notifications.unshift({ ...row, id: row.id || `n-${Date.now()}`, created_at: new Date().toISOString() });
}

function getMemoryTasks() {
    return [...memory.dailyTasks];
}

function getMemoryNotifications() {
    return [...memory.notifications];
}

function memoryAddTimeline(row) {
    const existingIndex = memory.farmTimelines.findIndex(
        (item) => String(item.farmer_id || "") === String(row.farmer_id || "") && item.date === row.date
    );
    const payload = {
        ...row,
        id: row.id || `timeline-${Date.now()}`,
        created_at: new Date().toISOString(),
    };
    if (existingIndex >= 0) {
        memory.farmTimelines[existingIndex] = payload;
        return payload;
    }
    memory.farmTimelines.unshift(payload);
    return payload;
}

function getMemoryTimelines() {
    return [...memory.farmTimelines];
}

module.exports = {
    initDb,
    runSchemaIfNeeded,
    query,
    get pool() {
        return pool;
    },
    get isMemory() {
        return useMemory || !pool;
    },
    memoryAddTask,
    memoryAddNotification,
    getMemoryTasks,
    getMemoryNotifications,
    memoryAddTimeline,
    getMemoryTimelines,
};
