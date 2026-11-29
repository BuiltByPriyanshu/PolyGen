# PolyGen — Member 3 Integration & Verification Checklist

## Phase 1 & 2: Backend Module Self-Audit (Complete)
- [x] `API_CONTRACT.md` locked with `queued`, `processing`, `completed`, `failed` statuses[cite: 3]
- [x] Input validation rejects empty/whitespace prompts and invalid options (`INVALID_PROMPT`)[cite: 1, 3]
- [x] Unique `job_<hex12>` IDs assigned and persisted in SQLite across restarts[cite: 1, 3]
- [x] Single-worker semaphore queue executes long-running generation asynchronously[cite: 1]
- [x] Deep glTF 2.0 binary header + JSON chunk verification runs before `completed`[cite: 1, 3]
- [x] Timeout, provider failure, and corrupted asset errors return safe messages without stack traces[cite: 1, 3]
- [x] API keys isolated in server `.env` and redacted from logs[cite: 1, 3]
- [x] Automated `pytest` suite and `scripts/mid_project_audit.py` passing[cite: 3]

## Phase 3: Cross-Module Integration (Week 3 Targets)
- [ ] Member 1 frontend connects to `POST /api/v1/jobs` and polls `GET /api/v1/jobs/{job_id}`
- [ ] Member 2 `generator/interface.py` linked and verified via `GET /ready` (`generator_module_linked: true`)
- [ ] Real generated `.glb` renders cleanly in Three.js / React-Three-Fiber canvas[cite: 3, 10]
- [ ] Full prompt-to-preview flow verified from a clean environment setup[cite: 1, 3]