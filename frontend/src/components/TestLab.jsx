import { useEffect, useRef, useState } from "react";
import { isMockMode } from "../services/api.js";
import { runJob } from "../services/runJob.js";
import { download, toCsv, toMarkdown } from "../services/testLog.js";

const STORAGE_KEY = "polygen.testlab.v1";

const DEFAULT_PROMPTS = [
  "A wooden chair",
  "A medieval broadsword with a blue sapphire in the hilt",
  "A low-poly red sports car with black wheels",
  "A simple coffee mug",
  "A stylized pine tree for a mobile game",
  "A rusted barrel with metal bands",
  "A treasure chest with a gold lock",
  "A sci-fi helmet with a glowing visor",
  "A cartoon house with a red roof",
  "A potted plant with large leaves",
].join("\n");

const BADGE_CLASS = { waiting: "queued", running: "processing", completed: "completed", failed: "failed", stopped: "failed" };

function loadSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.rows)) return saved;
  } catch {
    /* nothing saved yet */
  }
  return { promptText: DEFAULT_PROMPTS, rows: [] };
}

export default function TestLab({ onView }) {
  const [promptText, setPromptText] = useState(() => loadSaved().promptText);
  const [rows, setRows] = useState(() => loadSaved().rows);
  const [running, setRunning] = useState(false);
  const [copied, setCopied] = useState("");
  const stopRef = useRef(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ promptText, rows }));
    } catch {
      /* storage unavailable: the log just won't persist */
    }
  }, [promptText, rows]);

  const update = (id, patch) => setRows((current) => current.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  async function run() {
    const prompts = promptText.split("\n").map((p) => p.trim()).filter(Boolean);
    if (prompts.length === 0) return;

    stopRef.current = false;
    setRunning(true);
    const stamp = Date.now();
    const list = prompts.map((prompt, i) => ({
      id: `${stamp}-${i}`,
      prompt,
      status: "waiting",
      seconds: null,
      error: "",
      assetUrl: null,
      jobId: null,
      quality: "",
      note: "",
    }));
    setRows(list);

    for (const item of list) {
      if (stopRef.current) break;
      update(item.id, { status: "running" });
      const result = await runJob(item.prompt, { shouldStop: () => stopRef.current });
      update(item.id, {
        status: result.status,
        seconds: result.seconds,
        error: result.error || "",
        assetUrl: result.assetUrl || null,
        jobId: result.jobId || null,
      });
    }
    setRunning(false);
  }

  async function copyMarkdown() {
    try {
      await navigator.clipboard.writeText(toMarkdown(rows));
      setCopied("Copied.");
    } catch {
      setCopied("Copy failed. Use Export CSV instead.");
    }
    setTimeout(() => setCopied(""), 3000);
  }

  const done = rows.filter((r) => r.status === "completed");
  const failed = rows.filter((r) => r.status === "failed");
  const avg = done.length ? (done.reduce((sum, r) => sum + r.seconds, 0) / done.length).toFixed(1) : null;

  return (
    <section className="lab">
      {isMockMode && (
        <p className="banner">
          Mock mode is on, so these results come from a fixed sample model. They are not evaluation results. Set
          VITE_USE_MOCK=false and connect the backend to record real tests.
        </p>
      )}

      <div className="panel">
        <h2 className="panel-title">Test prompts</h2>
        <p className="muted">One prompt per line. Each runs in turn and records the result and time.</p>
        <textarea rows={8} value={promptText} onChange={(e) => setPromptText(e.target.value)} disabled={running} />
        <div className="row">
          <button type="button" className="primary" onClick={run} disabled={running}>
            {running ? "Running…" : "Run tests"}
          </button>
          {running && (
            <button type="button" className="outline" onClick={() => { stopRef.current = true; }}>
              Stop after current
            </button>
          )}
          <button
            type="button"
            className="outline"
            disabled={rows.length === 0}
            onClick={() => download("polygen-test-log.csv", toCsv(rows), "text/csv")}
          >
            Export CSV
          </button>
          <button type="button" className="outline" disabled={rows.length === 0} onClick={copyMarkdown}>
            Copy as Markdown
          </button>
          {copied && <span className="muted">{copied}</span>}
        </div>
      </div>

      {rows.length > 0 && (
        <div className="panel">
          <h2 className="panel-title">Results</h2>
          <p className="muted">
            {done.length} completed, {failed.length} failed, {rows.length} total
            {avg ? `. Average time for completed runs: ${avg} s.` : "."}
          </p>
          <div className="lab-table-wrap">
            <table className="lab-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Prompt</th>
                  <th>Result</th>
                  <th>Time (s)</th>
                  <th>Quality</th>
                  <th>Notes</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.id}>
                    <td>{i + 1}</td>
                    <td>{r.prompt}</td>
                    <td>
                      <span className={`badge badge-${BADGE_CLASS[r.status] || "queued"}`}>{r.status}</span>
                      {r.error && <div className="error">{r.error}</div>}
                    </td>
                    <td>{r.seconds ?? ""}</td>
                    <td>
                      <select
                        aria-label={`Quality for test ${i + 1}`}
                        value={r.quality}
                        onChange={(e) => update(r.id, { quality: e.target.value })}
                      >
                        <option value="">-</option>
                        <option>Good</option>
                        <option>Fair</option>
                        <option>Poor</option>
                      </select>
                    </td>
                    <td>
                      <input
                        aria-label={`Notes for test ${i + 1}`}
                        value={r.note}
                        placeholder="Missing texture, broken geometry…"
                        onChange={(e) => update(r.id, { note: e.target.value })}
                      />
                    </td>
                    <td>
                      {r.assetUrl && (
                        <button type="button" className="link-button" onClick={() => onView(r)}>
                          View
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
