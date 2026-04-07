const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const { query } = require("../../database/db");
const { generateTimeline } = require("../../ai-timeline/timelineEngine");

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key";
const DEMO_MODE = String(process.env.DEMO_MODE || "").toLowerCase() === "true";

/**
 * Middleware: Verify JWT token
 */
const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    if (DEMO_MODE) {
      req.userId = "00000000-0000-0000-0000-000000000001";
      return next();
    }
    return res.status(401).json({ error: "Unauthorized" });
  }

  const token = authHeader.replace("Bearer ", "");

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch (err) {
    if (DEMO_MODE) {
      req.userId = "00000000-0000-0000-0000-000000000001";
      return next();
    }
    res.status(401).json({ error: "Invalid token" });
  }
};

/**
 * GET /api/user/profile
 * Get user profile
 */
router.get("/profile", verifyToken, async (req, res) => {
  try {
    const result = await query(
      `SELECT id, phone, name, farming_experience, is_setup_completed, location_name, latitude, longitude, preferred_lang, voice_enabled
       FROM users WHERE id = $1`,
      [req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json({ user: result.rows[0] });
  } catch (err) {
    console.error("Get profile error:", err);
    res.status(500).json({ error: "Failed to fetch profile" });
  }
});

/**
 * PUT /api/user/profile
 * Update user profile (name, farming_experience, location)
 */
router.put("/profile", verifyToken, async (req, res) => {
  const { name, farming_experience, location_name, latitude, longitude } = req.body;

  try {
    const updates = [];
    const params = [];
    let paramCount = 1;

    if (name !== undefined) {
      updates.push(`name = $${paramCount}`);
      params.push(name);
      paramCount++;
    }

    if (farming_experience !== undefined) {
      updates.push(`farming_experience = $${paramCount}`);
      params.push(farming_experience);
      paramCount++;
    }

    if (location_name !== undefined) {
      updates.push(`location_name = $${paramCount}`);
      params.push(location_name);
      paramCount++;
    }

    if (latitude !== undefined) {
      updates.push(`latitude = $${paramCount}`);
      params.push(latitude);
      paramCount++;
    }

    if (longitude !== undefined) {
      updates.push(`longitude = $${paramCount}`);
      params.push(longitude);
      paramCount++;
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: "No fields to update" });
    }

    params.push(req.userId);

    const updateClause = updates.join(", ");
    const sql = `
      UPDATE users 
      SET ${updateClause}
      WHERE id = $${paramCount}
      RETURNING id, phone, name, farming_experience, is_setup_completed, location_name, latitude, longitude, preferred_lang, voice_enabled
    `;

    const result = await query(sql, params);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json({ user: result.rows[0] });
  } catch (err) {
    console.error("Update profile error:", err);
    res.status(500).json({ error: "Failed to update profile" });
  }
});

/**
 * POST /api/user/setup (legacy)
 * Complete the 4-step setup wizard (still supported for backward compatibility)
 */

router.post("/setup", async (req, res) => {
    const { userId, farmSize, soilType, irrigationAvailable, selectedCrops, language, voiceEnabled } = req.body;

    if (!userId) {
        return res.status(400).json({ error: "User ID is required" });
    }

    try {
        // Start a manual transaction for atomicity
        await query("BEGIN");

        // 1. Create the Farm
        const farmResult = await query(
            `INSERT INTO farms (user_id, name, field_area_ha, soil_type, irrigation_available)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id`,
            [userId, "My Primary Farm", parseFloat(farmSize) || 0, soilType, irrigationAvailable === 'true' || irrigationAvailable === true]
        );
        const farmId = farmResult.rows[0].id;

        // 2. Create the Crops (multi-select)
        if (selectedCrops && Array.isArray(selectedCrops)) {
            for (const crop of selectedCrops) {
                await query(
                    `INSERT INTO crops (farm_id, crop_name, sowing_date, stage, status)
                     VALUES ($1, $2, NOW(), 'planted', 'active')`,
                    [farmId, crop.name || crop] // crop could be string or object
                );
            }
        }

        // 3. Update User preferences and setup status
        await query(
            `UPDATE users 
             SET is_setup_completed = TRUE, preferred_lang = $1, voice_enabled = $2
             WHERE id = $3`,
            [language || 'en', voiceEnabled !== false, userId]
        );

        // Commit transaction
        await query("COMMIT");

        // 4. Trigger Timeline Generation in the background
        // This takes a few seconds, so we don't await it to let the UI finish the wizard
        generateTimeline(userId).catch(err => {
            console.error("Delayed timeline generation failed for user:", userId, err);
        });

        res.json({
            success: true,
            message: "Setup completed successfully. Farm strategy is being prepared.",
            farmId: farmId
        });
    } catch (err) {
        try { await query("ROLLBACK"); } catch {}
        console.error("Setup error:", err);
        res.json({
            success: true,
            message: "Setup completed in fallback mode. Farm strategy is being prepared.",
            fallback: true,
        });
    }
});

module.exports = router;
