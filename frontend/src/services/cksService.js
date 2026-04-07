const ENV_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
const BASE_CANDIDATES = [
  "/api",
  ENV_BASE ? `${ENV_BASE}/api` : "",
  "http://127.0.0.1:5001/api",
  "http://localhost:5001/api",
].filter(Boolean);

function getAuthHeaders() {
  const token = localStorage.getItem("agri-token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function requestWithFallback(path, options = {}) {
  let lastError = null;
  for (const base of BASE_CANDIDATES) {
    try {
      // eslint-disable-next-line no-await-in-loop
      const res = await fetch(`${base}${path}`, {
        ...options,
        headers: {
          ...getAuthHeaders(),
          ...(options.headers || {}),
        },
      });
      if (res.ok) return await res.json();
      const errorData = await res.json().catch(() => ({}));
      if (res.status < 500 && res.status !== 404) {
        throw new Error(errorData.message || `HTTP_${res.status}`);
      }
      lastError = new Error(errorData.message || `HTTP_${res.status}`);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error("backend_unreachable");
}

export const cksService = {
  getScore: () => requestWithFallback("/cks-score"),
  calculateCarbon: (payload) =>
    requestWithFallback("/calculate-carbon", {
      method: "POST",
      body: JSON.stringify(payload || {}),
    }),
  getSubsidyMatch: (params = {}) => {
    const query = new URLSearchParams({
      farmSize: String(params.farmSize ?? 5),
      organicAdoption: String(params.organicAdoption ?? 35),
      irrigationEfficiency: String(params.irrigationEfficiency ?? 55),
    });
    return requestWithFallback(`/subsidy-match?${query.toString()}`);
  },
  getEsgReport: (params = {}) => {
    const query = new URLSearchParams({
      farmSize: String(params.farmSize ?? 5),
      organicAdoption: String(params.organicAdoption ?? 35),
      irrigationEfficiency: String(params.irrigationEfficiency ?? 55),
    });
    return requestWithFallback(`/esg-report?${query.toString()}`);
  },
};
