import sys
import time
import httpx

BASE_URL = "http://127.0.0.1:8000"
FRONTEND_ORIGIN = "http://localhost:5173"


def verify_integration() -> None:
    print("1. Checking CORS preflight from Member 1 frontend origin...")
    cors_res = httpx.options(
        f"{BASE_URL}/api/v1/jobs",
        headers={
            "Origin": FRONTEND_ORIGIN,
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "Content-Type",
        },
        timeout=5.0,
    )
    assert cors_res.status_code == 200, f"CORS preflight failed: {cors_res.status_code}"
    assert cors_res.headers.get("access-control-allow-origin") == FRONTEND_ORIGIN
    print("   CORS preflight OK.")

    print("2. Checking /ready system status...")
    ready_res = httpx.get(f"{BASE_URL}/ready", timeout=5.0)
    ready_res.raise_for_status()
    checks = ready_res.json()["checks"]
    print(f"   Readiness checks: {checks}")

    print("3. Submitting integration job...")
    create_res = httpx.post(
        f"{BASE_URL}/api/v1/jobs",
        headers={"Origin": FRONTEND_ORIGIN},
        json={"prompt": "A carved obsidian chess rook with gold trim"},
        timeout=5.0,
    )
    create_res.raise_for_status()
    job_id = create_res.json()["job_id"]
    print(f"   Queued job_id={job_id}")

    print("4. Polling until completion...")
    job = {}
    for _ in range(60):
        poll = httpx.get(f"{BASE_URL}/api/v1/jobs/{job_id}", timeout=5.0)
        poll.raise_for_status()
        job = poll.json()
        if job["status"] in ("completed", "failed"):
            break
        time.sleep(0.5)

    assert job.get("status") == "completed", f"Job did not complete: {job}"
    asset_url = f"{BASE_URL}{job['result']['asset_url']}"

    print("5. Verifying .glb asset MIME type and CORS headers...")
    asset_res = httpx.get(asset_url, headers={"Origin": FRONTEND_ORIGIN}, timeout=10.0)
    asset_res.raise_for_status()
    assert asset_res.headers.get("content-type") == "model/gltf-binary"
    assert asset_res.headers.get("access-control-allow-origin") == FRONTEND_ORIGIN
    assert asset_res.content[:4] == b"glTF"
    print(f"   PASS: Verified {len(asset_res.content)} bytes served as model/gltf-binary.")


def test_glb_asset_serves_gltf_binary_mime_and_cors():
    create_res = client.post(
        "/api/v1/jobs",
        headers={"Origin": "http://localhost:5173"},
        json={"prompt": "A brass compass"},
    )
    job_id = create_res.json()["job_id"]
    poll_res = client.get(f"/api/v1/jobs/{job_id}").json()
    assert poll_res["status"] == "completed"

    asset_res = client.get(
        poll_res["result"]["asset_url"],
        headers={"Origin": "http://localhost:5173"},
    )
    assert asset_res.status_code == 200
    assert asset_res.headers["content-type"] == "model/gltf-binary"
    assert asset_res.headers["access-control-allow-origin"] == "http://localhost:5173"
    assert "inline; filename=" in asset_res.headers["content-disposition"]
if __name__ == "__main__":
    try:
        verify_integration()
    except Exception as exc:
        print(f"INTEGRATION CHECK FAILED: {exc}")
        sys.exit(1)