# PolyGen Backend - Orchestration & Asset Delivery

Owner: Member 3 (Backend, Integration & Delivery)
Contract Reference: See root API_CONTRACT.md

## Quickstart
1. From repo root: cp .env.example .env
2. cd backend && source .venv/bin/activate
3. pip install -r requirements.txt
4. pytest -v
5. uvicorn app.main:app --reload --port 8000

## Endpoints
- GET /health
- GET /ready
- POST /api/v1/jobs
- GET /api/v1/jobs/{job_id}
- GET /assets/{job_id}.glb
