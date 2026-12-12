"""Unified local launcher for AgriPulse AI (Single FastAPI Backend on 8000 + Vite Frontend on 5173)."""

from pathlib import Path
import os
import signal
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parent


def main() -> int:
    npm_cmd = "npm.cmd" if os.name == "nt" else "npm"
    port = os.environ.get("PORT", "8000")

    procs = [
        subprocess.Popen(
            [sys.executable, "-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", port],
            cwd=str(ROOT / "backend"),
        ),
        subprocess.Popen(
            [npm_cmd, "run", "dev", "--", "--port", "5173"],
            cwd=str(ROOT / "frontend"),
        ),
    ]

    print("AgriPulse AI services starting:")
    print("  - Frontend:        http://localhost:5173")
    print(f"  - Unified Backend: http://127.0.0.1:{port}/docs")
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
