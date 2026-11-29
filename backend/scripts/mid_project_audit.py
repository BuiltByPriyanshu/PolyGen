import subprocess
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
BACKEND_DIR = REPO_ROOT / "backend"


def check_no_secrets_tracked() -> bool:
    """Verifies .env and real credentials are absent from git-tracked files."""
    result = subprocess.run(
        ["git", "ls-files"],
        cwd=str(REPO_ROOT),
        capture_output=True,
        text=True,
        check=True,
    )
    tracked_files = result.stdout.splitlines()

    if ".env" in tracked_files or any(f.endswith("/.env") for f in tracked_files):
        print("[FAIL] .env file is tracked by Git!")
        return False

    forbidden_markers = ["sk-", "AI_PROVIDER_API_KEY=sk", "BEGIN PRIVATE KEY"]
    for rel_path in tracked_files:
        full_path = REPO_ROOT / rel_path
        if not full_path.is_file() or full_path.suffix in {".glb", ".db", ".png", ".jpg"}:
            continue
        content = full_path.read_text(encoding="utf-8", errors="ignore")
        for marker in forbidden_markers:
            if marker in content and "test_edge_cases.py" not in rel_path:
                print(f"[FAIL] Potential credential marker '{marker}' found in {rel_path}")
                return False

    print("[PASS] Credential & .env tracking audit passed.")
    return True


def check_required_deliverables_exist() -> bool:
    """Verifies all Week 1 & Week 2 Member 3 deliverables are present."""
    required = [
        REPO_ROOT / "API_CONTRACT.md",
        REPO_ROOT / "README.md",
        REPO_ROOT / ".env.example",
        BACKEND_DIR / "README.md",
        BACKEND_DIR / "requirements.txt",
        BACKEND_DIR / "pytest.ini",
        BACKEND_DIR / "app" / "main.py",
        BACKEND_DIR / "app" / "schemas.py",
        BACKEND_DIR / "app" / "services" / "orchestrator.py",
        BACKEND_DIR / "app" / "services" / "asset_verifier.py",
        BACKEND_DIR / "app" / "services" / "generator_adapter.py",
        BACKEND_DIR / "app" / "services" / "job_store.py",
    ]
    missing = [str(p.relative_to(REPO_ROOT)) for p in required if not p.exists()]
    if missing:
        print(f"[FAIL] Missing required deliverables: {missing}")
        return False

    print("[PASS] All required Phase 1 & Phase 2 files exist.")
    return True


def run_pytest_suite() -> bool:
    """Executes the full pytest suite and verifies 0 failures."""
    res = subprocess.run(
        [sys.executable, "-m", "pytest", "-q"],
        cwd=str(BACKEND_DIR),
        capture_output=True,
        text=True,
    )
    if res.returncode != 0:
        print("[FAIL] Pytest suite failed:\n", res.stdout, res.stderr)
        return False

    summary = res.stdout.strip().splitlines()[-1] if res.stdout.strip() else "passed"
    print(f"[PASS] Automated test suite passed ({summary}).")
    return True


def main() -> None:
    print("=== PolyGen Member 3: Mid-Project Self-Audit (Day 12) ===")
    checks = [
        check_required_deliverables_exist(),
        check_no_secrets_tracked(),
        run_pytest_suite(),
    ]
    if all(checks):
        print("\nRESULT: ALL SELF-AUDIT CHECKS PASSED. Ready for Week 3 integration.")
        sys.exit(0)
    else:
        print("\nRESULT: AUDIT FAILED. Resolve issues above before merging.")
        sys.exit(1)


if __name__ == "__main__":
    main()