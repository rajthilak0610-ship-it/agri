const app = require("./api/app");
const { startTimelineScheduler } = require("./ai-timeline/cronScheduler");

const PORT = process.env.PORT || 5001;

async function startServer() {
    app.listen(PORT, () => {
        console.log(`Autonomous Farm Decision Engine backend on ${PORT}`);
        // Start scheduler after server is already listening so startup stays fast.
        setImmediate(() => {
            startTimelineScheduler();
            console.log("Timeline scheduler started");
        });
    });
}

startServer().catch((error) => {
    console.error("Server startup failed:", error.message);
    process.exit(1);
});
