import { useEffect, useState } from "react";
import { isMockMode } from "./services/api.js";
import { useJob } from "./services/useJob.js";
import { useBackendStatus } from "./services/useBackendStatus.js";
import { addToHistory, loadHistory, saveHistory } from "./services/history.js";
import { kindFromName, releaseSource } from "./services/modelSource.js";
import PromptPanel from "./components/PromptPanel.jsx";
import StatusPanel from "./components/StatusPanel.jsx";
import HistoryPanel from "./components/HistoryPanel.jsx";
import LocalFilePanel from "./components/LocalFilePanel.jsx";
import TestLab from "./components/TestLab.jsx";
import Viewer from "./components/Viewer.jsx";

const TERMINAL = new Set(["completed", "failed"]);

const BACKEND_BADGE = {
  mock: ["badge-mock", "Mock data"],
  online: ["badge-online", "Backend online"],
  offline: ["badge-offline", "Backend offline"],
  checking: ["badge-checking", "Checking backend…"],
};

export default function App() {
  const { job, prompt: sentPrompt, startedAt, finishedAt, submitting, submitError, warning, submit, stop } = useJob();
  const backend = useBackendStatus();
  const [view, setView] = useState("studio"); // "studio" | "lab"
  const [history, setHistory] = useState(() => loadHistory());
  const [selected, setSelected] = useState(null); // a history entry being previewed
  const [localSource, setLocalSource] = useState(null); // a file opened from this computer

  function handleClearLocal() {
    releaseSource(localSource);
    setLocalSource(null);
  }

  function handleLoadLocal(next) {
    releaseSource(localSource);
    setSelected(null);
    setLocalSource(next);
  }

  function handleSelectHistory(item) {
    handleClearLocal();
    setSelected(item);
  }

  function handleSubmit(text) {
    setSelected(null);
    handleClearLocal();
    submit(text);
  }

  // Open a finished test-lab result in the studio viewer.
  function handleViewFromLab(row) {
    handleClearLocal();
    setSelected({ jobId: row.jobId || row.id, prompt: row.prompt, assetUrl: row.assetUrl, mock: isMockMode });
    setView("studio");
  }

  // Save each completed model to history once.
  useEffect(() => {
    if (job?.status !== "completed" || !job.assetUrl) return;
    if (history.some((item) => item.jobId === job.jobId)) return;
    const next = addToHistory(history, {
      jobId: job.jobId,
      prompt: sentPrompt,
      assetUrl: job.assetUrl,
      completedAt: Date.now(),
      mock: Boolean(job.metadata?.mock),
    });
    setHistory(next);
    saveHistory(next);
  }, [job?.status, job?.jobId]);

  function handleClearHistory() {
    setHistory([]);
    saveHistory([]);
    setSelected(null);
  }

  const busy = submitting || (job && !TERMINAL.has(job.status));
  const currentAsset = job?.status === "completed" ? job.assetUrl : null;
  const remoteUrl = selected ? selected.assetUrl : currentAsset;
  const remoteMock = selected ? selected.mock : isMockMode;
  const source =
    localSource || (remoteUrl ? { url: remoteUrl, kind: kindFromName(remoteUrl), mock: remoteMock } : null);
  const activeId = localSource ? null : selected ? selected.jobId : currentAsset ? job.jobId : null;
  const [badgeClass, badgeText] = BACKEND_BADGE[backend];

  return (
    <div className="app">
      <header className="topbar">
        <h1>PolyGen</h1>
        <span className="tagline">Describe an object, get a 3D model</span>
        <nav className="tabs" aria-label="Views">
          <button type="button" className="tab" role="tab" aria-selected={view === "studio"} onClick={() => setView("studio")}>
            Studio
          </button>
          <button type="button" className="tab" role="tab" aria-selected={view === "lab"} onClick={() => setView("lab")}>
            Test lab
          </button>
        </nav>
        <span className={`badge ${badgeClass}`} title={isMockMode ? "Results come from a fixed sample model, not an AI" : undefined}>
          {badgeText}
        </span>
      </header>

      {backend === "offline" && (
        <p className="banner" role="alert">
          Can't reach the backend. Check that it is running on port 8000, or set VITE_USE_MOCK=true to use mock mode.
        </p>
      )}

      {view === "lab" ? (
        <TestLab onView={handleViewFromLab} />
      ) : (
        <main className="workspace">
          <aside className="controls">
            <PromptPanel onSubmit={handleSubmit} busy={busy} submitError={submitError} />
            <StatusPanel
              job={job}
              prompt={sentPrompt}
              startedAt={startedAt}
              finishedAt={finishedAt}
              warning={warning}
              onRetry={handleSubmit}
              onStop={stop}
            />
            <HistoryPanel
              items={history}
              activeId={activeId}
              onSelect={handleSelectHistory}
              onClear={handleClearHistory}
            />
            <LocalFilePanel active={localSource} onLoad={handleLoadLocal} onClear={handleClearLocal} />
          </aside>

          <section className="stage" aria-label="3D preview">
            <Viewer source={source} />
          </section>
        </main>
      )}
    </div>
  );
}
