import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api.js";

const POLL_MS = Number(import.meta.env.VITE_POLL_MS) || 2000;
const TIMEOUT_MS = (Number(import.meta.env.VITE_JOB_TIMEOUT_S) || 300) * 1000;
const MAX_TRANSIENT_FAILURES = 3;
const TERMINAL = new Set(["completed", "failed"]);

// Owns one generation job: create it, poll it, survive short connection drops, give up cleanly.
export function useJob() {
  const [job, setJob] = useState(null); // { jobId, status, assetUrl?, error?, metadata? }
  const [prompt, setPrompt] = useState("");
  const [startedAt, setStartedAt] = useState(null);
  const [finishedAt, setFinishedAt] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [warning, setWarning] = useState("");
  const failures = useRef(0);

  const submit = useCallback(async (text) => {
    setSubmitting(true);
    setSubmitError("");
    setWarning("");
    setFinishedAt(null);
    setJob(null);
    failures.current = 0;
    try {
      const created = await api.createJob(text);
      setPrompt(text);
      setStartedAt(Date.now());
      setJob(created);
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  }, []);

  // Stops waiting. The server may still finish the job; the UI just no longer follows it.
  const stop = useCallback(() => {
    setWarning("");
    setJob((current) =>
      current && !TERMINAL.has(current.status)
        ? { jobId: current.jobId, status: "failed", error: "Stopped waiting. The server may still finish this job." }
        : current
    );
  }, []);

  useEffect(() => {
    if (job && TERMINAL.has(job.status) && startedAt && !finishedAt) setFinishedAt(Date.now());
  }, [job?.status]);

  useEffect(() => {
    if (!job || TERMINAL.has(job.status)) return undefined;
    let cancelled = false;
    let inFlight = false;

    const id = setInterval(async () => {
      if (inFlight) return;
      if (Date.now() - startedAt > TIMEOUT_MS) {
        setWarning("");
        setJob({
          jobId: job.jobId,
          status: "failed",
          error: `No result after ${Math.round(TIMEOUT_MS / 1000)} seconds. The generator may be overloaded. Try again.`,
        });
        return;
      }
      inFlight = true;
      try {
        const next = await api.getJob(job.jobId);
        if (cancelled) return;
        failures.current = 0;
        setWarning("");
        setJob(next);
      } catch (err) {
        if (cancelled) return;
        if (err.transient && failures.current < MAX_TRANSIENT_FAILURES - 1) {
          failures.current += 1;
          setWarning("Connection problem. Retrying…");
        } else {
          setWarning("");
          setJob({ jobId: job.jobId, status: "failed", error: err.message });
        }
      } finally {
        inFlight = false;
      }
    }, POLL_MS);

    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [job?.jobId, job?.status, startedAt]);

  return { job, prompt, startedAt, finishedAt, submitting, submitError, warning, submit, stop };
}
