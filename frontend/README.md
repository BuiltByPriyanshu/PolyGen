# PolyGen frontend

React + Vite + react-three-fiber UI for the PolyGen text-to-3D pipeline. Owner: Member 1.

## Run

```bash
cd frontend
npm install
cp .env.example .env.local   # Windows: copy .env.example .env.local
npm run dev
```

Open http://localhost:5173.

The app starts in **mock mode** (`VITE_USE_MOCK=true`): the job flow is simulated and a fixed sample `.glb` is
shown. Mock results are not AI-generated, and the header shows a "Mock data" badge. Prompts containing `fail`
or `slow` test the failed and long-running states.

For the real backend, set `VITE_USE_MOCK=false`. Requests to `/api/*` are proxied to `http://localhost:8000`
(see `vite.config.js`). Optional settings: `VITE_POLL_MS`, `VITE_JOB_TIMEOUT_S`.

## Features
- Prompt input with validation and examples
- Job status with elapsed time, retry, stop, connection-drop retries and a timeout
- Backend online/offline indicator
- `.glb` viewer: orbit, zoom, wireframe, auto-rotate, UV check, texture channels, HDRI lighting, exposure, screenshot
- Model info card (triangles, UVs, texture maps, size)
- Recent models and local file preview (`.glb`, `.gltf`, `.obj`)
- Test lab for batch prompts with a CSV / Markdown evaluation log

## Structure

```
src/
  App.jsx                         tabs, job and history wiring
  services/
    api.js                        backend calls (mock + real, /api/v1), error handling
    useJob.js                     create and poll one job
    useBackendStatus.js           backend health indicator
    runJob.js, testLog.js         test lab helpers
    history.js, modelSource.js, modelInfo.js, validation.js
  components/
    PromptPanel, StatusPanel, HistoryPanel, LocalFilePanel
    Viewer, ModelScene, LookControls, StageEnvironment, ModelInfo, ViewerErrorBoundary
    TestLab
docs/
  api-contract.md                 expected API shape (draft, pending the team contract)
  UI_GUIDE.md, TEST_LOG.md
```

## Known limits
- A `.gltf` with separate files will not load; use `.glb`.
- `.obj` files have no materials; attach a texture image to see one.
- HDRI presets need internet. Use a local `.hdr` in `public/hdri/` to work offline.
- History stores asset URLs, so entries stop loading if the backend deletes the files.
