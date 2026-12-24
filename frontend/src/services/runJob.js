import { api } from "./api.js";

const TERMINAL = new Set(["completed", "failed"]);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Runs one job to the end and returns a plain result object. Never throws.
export async function runJob(prompt, { pollMs = 2000, timeoutMs = 300000, shouldStop = () => false } = {}) {
  const started = Date.now();
  const seconds = () => Math.round((Date.now() - started) / 100) / 10;

  let job;
  try {
    job = await api.createJob(prompt);
  } catch (err) {
    return { status: "failed", error: err.message, seconds: seconds() };
  }

  let failures = 0;
  while (!TERMINAL.has(job.status)) {
    if (shouldStop()) return { status: "stopped", error: "Stopped.", jobId: job.jobId, seconds: seconds() };
    if (Date.now() - started > timeoutMs) {
      return { status: "failed", error: "Timed out.", jobId: job.jobId, seconds: seconds() };
    }
    await sleep(pollMs);
    try {
      job = await api.getJob(job.jobId);
      failures = 0;
    } catch (err) {
      if (err.transient && failures < 2) {
        failures += 1;
      } else {
        return { status: "failed", error: err.message, jobId: job.jobId, seconds: seconds() };
      }
    }
  }

  return {
    status: job.status,
    error: job.error || "",
    assetUrl: job.assetUrl || null,
    jobId: job.jobId,
    seconds: seconds(),
  };
}
