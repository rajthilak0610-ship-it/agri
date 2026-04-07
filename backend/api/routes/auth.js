const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const { query } = require("../../database/db");
const { v4: uuidv4 } = require("uuid");

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key";
const DEMO_MODE = String(process.env.DEMO_MODE || "").toLowerCase() === "true";
const memoryUsers = new Map();

// Generate random 6-digit OTP
function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function sanitizeUser(user) {
  return {
    id: user.id,
    phone: user.phone || null,
    name: user.name || "Farmer",
    farming_experience: user.farming_experience || "experienced",
    is_setup_completed: user.is_setup_completed !== false,
    preferred_lang: user.preferred_lang || "en",
    voice_enabled: user.voice_enabled !== false,
    location_name: user.location_name || "Unknown",
    latitude: user.latitude || null,
    longitude: user.longitude || null,
  };
}

function signUser(user) {
  return jwt.sign({ userId: user.id, phone: user.phone || "demo" }, JWT_SECRET, {
    expiresIn: "30d",
  });
}

async function findUserById(userId) {
  try {
    const result = await query(
      `SELECT id, phone, name, farming_experience, is_setup_completed, preferred_lang, voice_enabled, location_name, latitude, longitude
       FROM users WHERE id = $1`,
      [userId],
    );
    return result.rows[0] || null;
  } catch {
    return memoryUsers.get(String(userId)) || null;
  }
}

async function upsertUserByPhone(phone, payload = {}) {
  try {
    const existing = await query(`SELECT * FROM users WHERE phone = $1 LIMIT 1`, [phone]);
    if (existing.rows.length) return existing.rows[0];
    const created = await query(
      `INSERT INTO users (phone, name, farming_experience, is_setup_completed, preferred_lang, voice_enabled, location_name, latitude, longitude)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id, phone, name, farming_experience, is_setup_completed, preferred_lang, voice_enabled, location_name, latitude, longitude`,
      [
        phone,
        payload.name || "Farmer",
        payload.farming_experience || "experienced",
        payload.is_setup_completed !== false,
        payload.preferred_lang || "en",
        payload.voice_enabled !== false,
        payload.location_name || "Unknown",
        payload.latitude || null,
        payload.longitude || null,
      ],
    );
    return created.rows[0];
  } catch {
    const key = String(phone || uuidv4());
    const found = [...memoryUsers.values()].find((item) => item.phone === phone);
    if (found) return found;
    const user = sanitizeUser({
      id: uuidv4(),
      phone: key,
      ...payload,
    });
    memoryUsers.set(String(user.id), user);
    return user;
  }
}

/**
 * POST /api/auth/send-otp
 * Send OTP to phone number
 */
router.post("/send-otp", async (req, res) => {
  const { phone } = req.body;

  if (!phone || phone.length < 10) {
    return res.status(400).json({ error: "Valid phone number required" });
  }

  try {
    if (DEMO_MODE) {
      return res.json({
        success: true,
        message: "OTP sent successfully (demo mode)",
        otp_code: "123456",
      });
    }

    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Delete any existing unverified OTPs for this phone
    await query(`DELETE FROM otps WHERE phone = $1 AND verified_at IS NULL`, [phone]);

    // Insert new OTP
    await query(
      `INSERT INTO otps (phone, otp_code, expires_at) VALUES ($1, $2, $3)`,
      [phone, otp, expiresAt]
    );

    // TODO: In production, send OTP via SMS service (Twilio, AWS SNS, etc.)
    // For now, we log it for development
    console.log(`[OTP] Phone: ${phone}, Code: ${otp}`);

    res.json({
      success: true,
      message: "OTP sent successfully",
      // For hackathon demo, return OTP (remove in production!)
      otp_code: otp,
    });
  } catch (err) {
    console.error("Send OTP error:", err);
    res.status(500).json({ error: "Failed to send OTP" });
  }
});

/**
 * POST /api/auth/verify-otp
 * Verify OTP and login/create user
 */
router.post("/verify-otp", async (req, res) => {
  const { phone, otp_code } = req.body;

  if (!phone || !otp_code) {
    return res.status(400).json({ error: "Phone and OTP required" });
  }

  try {
    if (DEMO_MODE && otp_code === "123456") {
      const user = await upsertUserByPhone(phone, { is_setup_completed: true, farming_experience: "experienced" });
      return res.json({
        success: true,
        message: "OTP verified successfully (demo mode)",
        user: sanitizeUser(user),
        token: signUser(user),
      });
    }

    // Find valid OTP
    const otpResult = await query(
      `SELECT * FROM otps 
       WHERE phone = $1 
       AND otp_code = $2 
       AND verified_at IS NULL 
       AND expires_at > NOW()
       ORDER BY created_at DESC 
       LIMIT 1`,
      [phone, otp_code]
    );

    if (otpResult.rows.length === 0) {
      return res.status(401).json({ error: "Invalid or expired OTP" });
    }

    const otpRecord = otpResult.rows[0];

    // Check attempts
    if (otpRecord.attempts >= otpRecord.max_attempts) {
      return res.status(401).json({ error: "OTP attempts exceeded" });
    }

    // Mark OTP as verified
    await query(`UPDATE otps SET verified_at = NOW() WHERE id = $1`, [otpRecord.id]);

    // Check if user exists
    const userResult = await query(`SELECT * FROM users WHERE phone = $1`, [phone]);

    let user;
    if (userResult.rows.length > 0) {
      // Existing user - just login
      user = userResult.rows[0];
    } else {
      // New user - create temporarily
      const newUserResult = await query(
        `INSERT INTO users (phone, farming_experience, is_setup_completed)
         VALUES ($1, 'beginner', FALSE)
         RETURNING id, phone, name, farming_experience, is_setup_completed, preferred_lang, voice_enabled, location_name, latitude, longitude`,
        [phone]
      );
      user = newUserResult.rows[0];
    }

    const token = signUser(user);

    res.json({
      success: true,
      message: "OTP verified successfully",
      user: {
        id: user.id,
        phone: user.phone,
        name: user.name,
        farming_experience: user.farming_experience,
        is_setup_completed: user.is_setup_completed,
        location_name: user.location_name,
        latitude: user.latitude,
        longitude: user.longitude,
      },
      token: token,
    });
  } catch (err) {
    console.error("Verify OTP error:", err);
    res.status(500).json({ error: "OTP verification failed" });
  }
});

/**
 * GET /api/auth/me
 * Check current session (verify JWT token)
 */
router.get("/me", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const token = authHeader.replace("Bearer ", "");

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const userId = decoded.userId;

    const user = await findUserById(userId);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    res.json({ user: sanitizeUser(user) });
  } catch (err) {
    console.error("Auth check error:", err);
    if (err.name === "TokenExpiredError") {
      return res.status(401).json({ error: "Token expired" });
    }
    res.status(401).json({ error: "Invalid token" });
  }
});

/**
 * POST /api/auth/create-user
 * Instant hackathon/demo login with graceful fallback (DB optional).
 */
router.post("/create-user", async (req, res) => {
  try {
    const body = req.body || {};
    const user = await upsertUserByPhone(body.phone || `demo-${Date.now()}`, {
      name: body.name || "Farmer",
      farming_experience: body.farming_experience || body.farmingExperience || "experienced",
      is_setup_completed: true,
      preferred_lang: body.preferred_lang || "en",
      voice_enabled: body.voice_enabled !== false,
      location_name: body.location_name || body.locationName || "Unknown",
      latitude: body.latitude || null,
      longitude: body.longitude || null,
    });

    res.json({
      success: true,
      user: sanitizeUser(user),
      token: signUser(user),
      mode: DEMO_MODE ? "demo" : "live",
    });
  } catch (err) {
    console.error("Create-user error:", err.message);
    const fallbackUser = sanitizeUser({
      id: uuidv4(),
      phone: `demo-${Date.now()}`,
      name: "Farmer",
      farming_experience: "experienced",
      is_setup_completed: true,
    });
    memoryUsers.set(String(fallbackUser.id), fallbackUser);
    res.status(200).json({
      success: true,
      user: fallbackUser,
      token: signUser(fallbackUser),
      mode: "fallback",
    });
  }
});

module.exports = router;
