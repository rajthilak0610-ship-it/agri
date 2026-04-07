const memoryService = require("./memoryService");
const { generateTimelineForAllActiveUsers } = require("./timelineEngine");

let timeoutRef = null;

function msUntilNext600() {
    const now = new Date();
    const next = new Date(now);
    next.setHours(6, 0, 0, 0); // Corrected to 6 AM per requirement
    if (next <= now) {
        next.setDate(next.getDate() + 1);
    }
    return next.getTime() - now.getTime();
}

async function runSchedulerCycle() {
    try {
        const outputs = await generateTimelineForAllActiveUsers({ date: memoryService.isoDate() });
        console.log(`[AI Timeline] Generated ${outputs.length} timeline(s) for ${memoryService.isoDate()}.`);
    } catch (error) {
        console.error("[AI Timeline] Scheduler run failed:", error.message);
    } finally {
        scheduleNextRun();
    }
}

function scheduleNextRun() {
    if (timeoutRef) clearTimeout(timeoutRef);
    const delay = msUntilNext600();
    timeoutRef = setTimeout(runSchedulerCycle, delay);
    console.log(`[AI Timeline] Next automatic run scheduled in ${Math.round(delay / 60000)} minute(s).`);
}

async function runStartupCatchup() {
    try {
        await generateTimelineForAllActiveUsers({ date: memoryService.isoDate() });
        console.log("[AI Timeline] Startup catch-up completed.");
    } catch (error) {
        console.error("[AI Timeline] Startup catch-up failed:", error.message);
    }
}

function startTimelineScheduler() {
    console.log("Timeline Engine Started");
    if (String(process.env.TIMELINE_STARTUP_CATCHUP || "").toLowerCase() === "true") {
        runStartupCatchup().catch((err) => {
            console.error("[AI Timeline] Startup catch-up error:", err.message);
        });
    }
    scheduleNextRun();
}

function stopTimelineScheduler() {
    if (timeoutRef) {
        clearTimeout(timeoutRef);
        timeoutRef = null;
    }
}

module.exports = {
    startTimelineScheduler,
    stopTimelineScheduler,
    generateTimelineForAllActiveUsers: runStartupCatchup, // Requested alias
};
