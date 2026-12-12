"""Unified local launcher for AgriPulse AI (AI Backend + ML/Mandi Backend + Vite Frontend)."""

from pathlib import Path
import os
import signal
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parent


def main() -> int:
    npm_cmd = "npm.cmd" if os.name == "nt" else "npm"
    env_ml = os.environ.copy()
    env_ml.setdefault("ML_BACKEND_PORT", "8001")

    procs = [
        subprocess.Popen(
            [sys.executable, "-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", "8000"],
            cwd=str(ROOT / "frontend" / "backend"),
        ),
        subprocess.Popen(
            [sys.executable, "-m", "uvicorn", "mandi_api:app", "--host", "127.0.0.1", "--port", env_ml["ML_BACKEND_PORT"]],
            cwd=str(ROOT / "backend"),
            env=env_ml,
        ),
        subprocess.Popen(
            [npm_cmd, "run", "dev", "--", "--port", "5173"],
            cwd=str(ROOT / "frontend"),
        ),
    ]

    print("AgriPulse AI services starting:")
    print("  - Frontend:      http://localhost:5173")
    print("  - AI/RAG API:    http://127.0.0.1:8000/docs")
    print(f"  - ML/Mandi API:  http://127.0.0.1:{env_ml['ML_BACKEND_PORT']}/docs")
    print("Press Ctrl+C to stop all services.")

    try:
        while all(p.poll() is None for p in procs):
            time.sleep(0.5)
    except KeyboardInterrupt:
        print("\nStopping AgriPulse AI services...")
    finally:
        for p in procs:
            if p.poll() is None:
                try:
                    p.send_signal(signal.SIGTERM)
                except Exception:
                    p.kill()
        for p in procs:
            try:
                p.wait(timeout=5)
            except Exception:
                p.kill()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
