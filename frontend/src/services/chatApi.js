const REQUEST_TIMEOUT_MS = 25000;
const ENV_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
const BASE_CANDIDATES = [
  "/api",
  ENV_BASE ? `${ENV_BASE}/api` : "",
].filter(Boolean);
let preferredBase = BASE_CANDIDATES[0] || "";

function withTimeoutFetch(url, options = {}) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  return fetch(url, { ...options, signal: controller.signal }).finally(() => clearTimeout(timeoutId));
}

export async function streamChat({ message, history = [], farmerCtx = {}, lang = "en" }, onChunk) {
  const candidates = [preferredBase, ...BASE_CANDIDATES].filter(Boolean).filter((value, index, arr) => arr.indexOf(value) === index);
  let res = null;
  let lastErr = null;
  for (const base of candidates) {
    try {
      // eslint-disable-next-line no-await-in-loop
      res = await withTimeoutFetch(`${base}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history, farmerCtx, lang, stream: true }),
      });
      if (res.ok && res.body) {
        preferredBase = base;
        break;
      }
      lastErr = new Error(`chat_http_${res.status}`);
    } catch (err) {
      lastErr = err;
    }
  }
  if (!res || !res.ok) throw lastErr || new Error("backend_unreachable");
  if (!res.body) throw new Error("chat_stream_unavailable");

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let full = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value, { stream: true });
    full += chunk;
    onChunk?.(full);
  }

  return full;
}

export async function voiceChat({ transcript, farmerCtx = {}, lang = "en" }) {
  const candidates = [preferredBase, ...BASE_CANDIDATES].filter(Boolean).filter((value, index, arr) => arr.indexOf(value) === index);
  let lastErr = null;
  for (const base of candidates) {
    try {
      // eslint-disable-next-line no-await-in-loop
      const res = await withTimeoutFetch(`${base}/voice`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript, farmerCtx, lang }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && !data?.error) {
        preferredBase = base;
        return data;
      }
      lastErr = new Error(data?.message || "voice_failed");
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error("backend_unreachable");
}

export async function imageAnalysis({ image, question, farmerCtx = {}, lang = "en" }) {
  const candidates = [preferredBase, ...BASE_CANDIDATES].filter(Boolean).filter((value, index, arr) => arr.indexOf(value) === index);
  let lastErr = null;
  for (const base of candidates) {
    try {
      // eslint-disable-next-line no-await-in-loop
      const res = await withTimeoutFetch(`${base}/image-analysis`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image, question, farmerCtx, lang }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && !data?.error) {
        preferredBase = base;
        return data;
      }
      lastErr = new Error(data?.message || "image_analysis_failed");
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error("backend_unreachable");
}
