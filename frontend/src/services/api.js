// All backend communication lives here. Components never call fetch directly.
// Job statuses: "queued" | "processing" | "completed" | "failed"

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== "false";
const API_BASE = "/api/v1";
const REQUEST_TIMEOUT_MS = 15000;
const MOCK_ASSET_URL =
  import.meta.env.VITE_MOCK_ASSET_URL ||
  "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/Duck/glTF-Binary/Duck.glb";

export const isMockMode = USE_MOCK;

// "transient" errors (network, timeout, 5xx, 429) are worth retrying while polling.
export class ApiError extends Error {
  constructor(message, { transient = false, status = 0 } = {}) {
    super(message);
    this.name = "ApiError";
    this.transient = transient;
    this.status = status;
  }
}

// ---------------------------------------------------------------- real API
const STATUS_ALIASES = {
  queued: "queued", pending: "queued", waiting: "queued",
  processing: "processing", running: "processing", in_progress: "processing", started: "processing",
  completed: "completed", complete: "completed", success: "completed", succeeded: "completed", done: "completed",
  failed: "failed", failure: "failed", error: "failed",
};

// Accept camelCase or snake_case, and check the response makes sense before the UI trusts it.
function normalizeJob(data) {
  const raw = data.status;
  const status = STATUS_ALIASES[String(raw ?? "").toLowerCase()];
  const job = {
    jobId: data.jobId ?? data.job_id ?? data.id,
    status: status || "failed",
    assetUrl: data.assetUrl ?? data.asset_url ?? null,
    error: data.error ?? data.message ?? null,
    metadata: data.metadata ?? null,
  };
  if (!status) {
    job.error = `Unexpected job status "${raw}" from the server.`;
  } else if (job.status === "completed" && !job.assetUrl) {
    job.status = "failed";
    job.error = "The server reported success but gave no model file.";
  }
  return job;
}

function messageFromBody(body) {
  const detail = body && (body.error ?? body.detail ?? body.message);
  if (typeof detail === "string" && detail) return detail;
  if (Array.isArray(detail) && detail[0] && detail[0].msg) return detail[0].msg; // FastAPI validation errors
  return null;
}

async function fetchWithTimeout(url, options = {}, ms = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function request(path, options) {
  let res;
  try {
    res = await fetchWithTimeout(path, options);
  } catch (err) {
    if (err.name === "AbortError") {
      throw new ApiError("The server took too long to respond.", { transient: true });
    }
    throw new ApiError("Could not reach the PolyGen server. Check that the backend is running.", { transient: true });
  }

  let body = null;
  try {
    body = await res.json();
  } catch {
    /* response had no JSON body */
  }

  if (!res.ok) {
    const transient = res.status >= 500 || res.status === 429;
    const fallback =
      res.status === 404 ? "Not found."
      : res.status === 429 ? "Too many requests. Wait a moment and try again."
      : res.status >= 500 ? `The server had a problem (${res.status}).`
      : `The request was rejected (${res.status}).`;
    throw new ApiError(messageFromBody(body) || fallback, { transient, status: res.status });
  }
  if (!body) throw new ApiError("The server sent an unreadable response.");
  return normalizeJob(body);
}

const realApi = {
  createJob: (prompt) =>
    request(`${API_BASE}/jobs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt }),
    }),
  getJob: (jobId) => request(`${API_BASE}/jobs/${encodeURIComponent(jobId)}`),
};

// Is the backend reachable? Any answer below 500 counts as online, even a 404 for a missing
// health route. (Ask Member 3 for GET /api/v1/health.) A dead proxy target answers with a 5xx.
export async function checkBackend() {
  if (USE_MOCK) return { ok: true, mock: true };
  try {
    const res = await fetchWithTimeout(`${API_BASE}/health`, {}, 4000);
    return { ok: res.status < 500 };
  } catch {
    return { ok: false };
  }
}

// ---------------------------------------------------------------- mock API
// MOCK ONLY: simulates job states and always returns a fixed sample model.
// Nothing returned here is AI-generated. Prompts containing "fail" fail; "slow" takes about 20 seconds.
const mockJobs = new Map();

const mockApi = {
  async createJob(prompt) {
    await new Promise((r) => setTimeout(r, 300));
    const jobId = `mock-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    mockJobs.set(jobId, { prompt, createdAt: Date.now() });
    return { jobId, status: "queued" };
  },
  async getJob(jobId) {
    await new Promise((r) => setTimeout(r, 150));
    const job = mockJobs.get(jobId);
    if (!job) throw new ApiError("Job not found.", { status: 404 });
    const text = job.prompt.toLowerCase();
    const elapsed = Date.now() - job.createdAt;
    const finishAt = text.includes("slow") ? 20000 : 6000;

    if (elapsed < 2000) return { jobId, status: "queued" };
    if (elapsed < finishAt) return { jobId, status: "processing" };
    if (text.includes("fail")) {
      return { jobId, status: "failed", error: "Mock failure: the generator did not return a model." };
    }
    return {
      jobId,
      status: "completed",
      assetUrl: MOCK_ASSET_URL,
      metadata: { format: "glb", mock: true },
    };
  },
};

export const api = USE_MOCK ? mockApi : realApi;
