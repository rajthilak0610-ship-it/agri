import { API_BASE } from "../lib/api.js";

let cachedVideoPath = null;
let cachedPromise = null;

async function fetchFrom(url) {
  const response = await fetch(url, { method: "GET" });
  if (!response.ok) throw new Error(`video_loader_http_${response.status}`);
  const data = await response.json();
  return data?.videoPath || null;
}

export async function getAutoVideoPath() {
  if (cachedVideoPath) return cachedVideoPath;
  if (cachedPromise) return cachedPromise;

  cachedPromise = (async () => {
    const urls = [
      `${API_BASE}/api/get-video`,
      "/api/get-video",
    ];

    for (const url of urls) {
      try {
        // eslint-disable-next-line no-await-in-loop
        const path = await fetchFrom(url);
        if (path) {
          cachedVideoPath = path;
          return path;
        }
      } catch (_error) {
        // try next candidate
      }
    }
    return null;
  })();

  const result = await cachedPromise;
  cachedPromise = null;
  return result;
}

