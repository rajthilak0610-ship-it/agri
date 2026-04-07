/**
 * Demo User Seeding Script
 * Run this to create a demo account with complete setup data
 * Usage: npm run seed:demo or node backends/seeds/demo-user.js
 * Usage for OTP system: Just use phone 9876543210
 */

require("dotenv").config({ path: "../.env" });
const { v4: uuidv4 } = require("uuid");
const { query } = require("../database/db");

const DEMO_DATA = {
  id: uuidv4(),
  name: "Demo Farmer",
  phone: "9876543210",
  farming_experience: "experienced",
  // Location: Namakkal, Tamil Nadu (approximate coordinates)
  latitude: 11.7268,
  longitude: 78.7615,
  location_name: "Namakkal, Tamil Nadu, India",
  preferred_lang: "en",
  voice_enabled: true,
  is_setup_completed: true,
};

const FARM_DATA = {
  id: uuidv4(),
  name: "Demo Farm - Namakkal",
  location: "Namakkal, Tamil Nadu",
  farm_type: "field",
  field_area_ha: 5.5,
  soil_type: "Alluvial",
  irrigation_available: true,
};

const CROPS = [
  { crop_name: "Paddy/Rice", variety: "BPT 5204", stage: "vegetative", status: "active" },
  { crop_name: "Sugarcane", variety: "Co 86032", stage: "growth", status: "active" },
  { crop_name: "Maize", variety: "Hybrid", stage: "planted", status: "active" },
];

async function seedDemoUser() {
  try {
    console.log("Initializing database...");
    await require("../database/db").runSchemaIfNeeded();

    // Check if demo user already exists
    const existingUser = await query(
      `SELECT id FROM users WHERE phone = $1`,
      [DEMO_DATA.phone]
    );

    let userId;

    if (existingUser.rows.length > 0) {
      userId = existingUser.rows[0].id;
      console.log("✓ Demo user already exists:", userId);
    } else {
      // Create demo user (OTP schema - no password)
      const userResult = await query(
        `INSERT INTO users (id, phone, name, farming_experience, latitude, longitude, location_name, is_setup_completed, preferred_lang, voice_enabled)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING id`,
        [
          DEMO_DATA.id,
          DEMO_DATA.phone,
          DEMO_DATA.name,
          DEMO_DATA.farming_experience,
          DEMO_DATA.latitude,
          DEMO_DATA.longitude,
          DEMO_DATA.location_name,
          DEMO_DATA.is_setup_completed,
          DEMO_DATA.preferred_lang,
          DEMO_DATA.voice_enabled,
        ]
      );

      userId = userResult.rows[0].id;
      console.log("✓ Created demo user:", userId);
    }

    // Create or update farm
    const existingFarm = await query(
      `SELECT id FROM farms WHERE user_id = $1`,
      [userId]
    );

    let farmId;

    if (existingFarm.rows.length > 0) {
      farmId = existingFarm.rows[0].id;
      console.log("✓ Farm already exists:", farmId);
    } else {
      const farmResult = await query(
        `INSERT INTO farms (id, user_id, name, location, farm_type, field_area_ha, soil_type, irrigation_available)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id`,
        [
          FARM_DATA.id,
          userId,
          FARM_DATA.name,
          FARM_DATA.location,
          FARM_DATA.farm_type,
          FARM_DATA.field_area_ha,
          FARM_DATA.soil_type,
          FARM_DATA.irrigation_available,
        ]
      );

      farmId = farmResult.rows[0].id;
      console.log("✓ Farm created:", farmId);
    }

    // Get existing crops for this farm
    const existingCrops = await query(
      `SELECT id FROM crops WHERE farm_id = $1`,
      [farmId]
    );

    if (existingCrops.rows.length === 0) {
      // Create crops
      for (const crop of CROPS) {
        await query(
          `INSERT INTO crops (farm_id, crop_name, variety, sowing_date, stage, status)
           VALUES ($1, $2, $3, NOW(), $4, $5)`,
          [farmId, crop.crop_name, crop.variety, crop.stage, crop.status]
        );
      }
      console.log("✓ Created", CROPS.length, "crops");
    } else {
      console.log("✓ Crops already exist for this farm");
    }

    // Create sample timeline
    const today = new Date().toISOString().split("T")[0];
    const timelineData = {
      status: "ready",
      date: today,
      phases: [
        {
          title: "Morning Field Check",
          time: "6:00 AM - 8:00 AM",
          tasks: ["Check soil moisture", "Look for pest damage", "Monitor irrigation"],
          priority: "high",
          completed: false,
        },
        {
          title: "Midday Activities",
          time: "10:00 AM - 2:00 PM",
          tasks: ["Apply fertilizer", "Pruning if needed", "Weed control"],
          priority: "medium",
          completed: false,
        },
        {
          title: "Evening Inspection",
          time: "4:00 PM - 6:00 PM",
          tasks: ["Check weather alerts", "Water management", "Record observations"],
          priority: "medium",
          completed: false,
        },
      ],
    };

    const existingTimeline = await query(
      `SELECT id FROM farm_timelines WHERE farmer_id = $1 AND date = $2::date`,
      [userId, today]
    );

    if (existingTimeline.rows.length === 0) {
      await query(
        `INSERT INTO farm_timelines (farmer_id, date, timeline_json)
         VALUES ($1, $2::date, $3)`,
        [userId, today, JSON.stringify(timelineData)]
      );
      console.log("✓ Created today's timeline");
    } else {
      console.log("✓ Timeline already exists for today");
    }

    console.log("\n✓ Demo user setup complete!");
    console.log("\nDemo Login Details:");
    console.log("  Phone:", DEMO_DATA.phone);
    console.log("  (You'll receive OTP via SMS/Email)");
    console.log("\nDemo Farmer Profile:");
    console.log("  Name:", DEMO_DATA.name);
    console.log("  Experience:", DEMO_DATA.farming_experience);
    console.log("  Location:", DEMO_DATA.location_name);
    console.log("\nDemo Farm Data:");
    console.log("  Name:", FARM_DATA.name);
    console.log("  Size:", FARM_DATA.field_area_ha, "hectares");
    console.log("  Soil Type:", FARM_DATA.soil_type);
    console.log("  Irrigation:", FARM_DATA.irrigation_available ? "Yes" : "No");
    console.log("  Crops:", CROPS.map((c) => c.crop_name).join(", "));

    process.exit(0);
  } catch (error) {
    console.error("✗ Error seeding demo user:", error);
    process.exit(1);
  }
}

seedDemoUser();
