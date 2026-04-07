/**
 * Geolocation Service
 * Handles GPS detection and reverse geocoding
 */

/**
 * Request current location from browser
 * Returns { latitude, longitude, accuracy, error }
 */
export function getCurrentLocation() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve({ 
        error: "Geolocation not supported",
        latitude: null,
        longitude: null
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          error: null
        });
      },
      (error) => {
        console.warn("Geolocation error:", error);
        resolve({
          error: error.message,
          latitude: null,
          longitude: null
        });
      },
      {
        timeout: 10000,
        enableHighAccuracy: true
      }
    );
  });
}

/**
 * Reverse geocode coordinates to location name
 * Uses OpenStreetMap Nominatim API (free)
 * Returns { location_name, address_parts, error }
 */
export async function reverseGeocode(latitude, longitude) {
  try {
    // Use OpenStreetMap Nominatim (free, no API key required)
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
      {
        headers: {
          "User-Agent": "Agri-Claim-AI/1.0"
        }
      }
    );

    if (!response.ok) {
      throw new Error(`Geocoding failed: ${response.status}`);
    }

    const data = await response.json();
    
    // Format location name
    const address = data.address || {};
    const locationName = formatLocationName(address);

    return {
      location_name: locationName,
      address: data.address,
      error: null
    };
  } catch (err) {
    console.error("Reverse geocoding error:", err);
    return {
      location_name: "Unknown Location",
      address: null,
      error: err.message
    };
  }
}

/**
 * Format address object into readable location string
 * Priority: village > city > district > state > country
 */
function formatLocationName(address) {
  if (!address) return "Unknown Location";

  const parts = [];

  // Try village first
  if (address.village) parts.push(address.village);
  else if (address.town) parts.push(address.town);
  else if (address.city) parts.push(address.city);

  // Add district/county
  if (address.county && address.county !== parts[0]) {
    parts.push(address.county);
  } else if (address.district && address.district !== parts[0]) {
    parts.push(address.district);
  }

  // Add state/province
  if (address.state) {
    parts.push(address.state);
  }

  if (parts.length === 0 && address.country) {
    parts.push(address.country);
  }

  return parts.join(", ") || "Unknown Location";
}

/**
 * Get full geolocation data
 * Combines GPS coordinates with reverse geocoding
 */
export async function getFullLocation() {
  const coords = await getCurrentLocation();

  if (coords.error) {
    return {
      latitude: null,
      longitude: null,
      location_name: null,
      error: coords.error,
      permission_granted: false
    };
  }

  const geocoded = await reverseGeocode(coords.latitude, coords.longitude);

  return {
    latitude: coords.latitude,
    longitude: coords.longitude,
    location_name: geocoded.location_name,
    address: geocoded.address,
    accuracy: coords.accuracy,
    error: geocoded.error,
    permission_granted: true
  };
}
