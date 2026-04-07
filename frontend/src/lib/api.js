/**
 * API Client with Health Checks
 * Handles backend connectivity and error management
 */

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5001";
const TIMEOUT = 8000; // 8 second timeout
let healthCheckCache = { isHealthy: null, timestamp: 0 };

/**
 * Health check with caching (5 second cache)
 */
export async function checkBackendHealth() {
  const now = Date.now();
  
  // Use cached result if fresh (< 5 seconds old)
  if (healthCheckCache.isHealthy !== null && now - healthCheckCache.timestamp < 5000) {
    return healthCheckCache.isHealthy;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT);

    const response = await fetch(`${API_BASE}/health`, {
      method: "GET",
      signal: controller.signal,
    });

    clearTimeout(timeout);
    const isHealthy = response.ok;
    
    healthCheckCache = { isHealthy, timestamp: now };
    return isHealthy;
  } catch (error) {
    console.error("Health check failed:", error.message);
    healthCheckCache = { isHealthy: false, timestamp: now };
    return false;
  }
}

/**
 * Generic fetch with timeout + error handling
 */
async function fetchWithTimeout(url, options = {}) {
  const timeout = options.timeout || TIMEOUT;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      let errorMsg = `HTTP ${response.status}`;
      try {
        const data = await response.json();
        errorMsg = data.detail || data.message || errorMsg;
      } catch {}
      throw new Error(errorMsg);
    }

    return await response.json();
  } catch (error) {
    clearTimeout(timeoutId);
    if (error.name === "AbortError") {
      throw new Error("Request timeout - backend is not responding");
    }
    throw error;
  }
}

/**
 * API wrapper that checks health first
 */
export async function apiCall(endpoint, options = {}) {
  try {
    // Check backend health first
    const isHealthy = await checkBackendHealth();
    if (!isHealthy) {
      throw new Error("Backend service is not available. Please ensure backend is running on port 5001.");
    }

    const url = `${API_BASE}${endpoint}`;
    return await fetchWithTimeout(url, {
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      ...options,
    });
  } catch (error) {
    console.error(`API Error (${endpoint}):`, error.message);
    throw error;
  }
}

export { API_BASE };
