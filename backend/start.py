import os
from getpass import getpass
from pathlib import Path
import uvicorn
from mandi_api import app

if __name__ == '__main__':
    os.chdir(Path(__file__).resolve().parent)
    if not os.getenv("DATA_GOV_API_KEY", "").strip():
        os.environ["DATA_GOV_API_KEY"] = getpass("Paste data.gov.in API key (hidden, Enter skips): ").strip()
    port = int(os.getenv("ML_BACKEND_PORT", "8001"))
    print(f"API documentation: http://127.0.0.1:{port}/docs")
    uvicorn.run(app, host="127.0.0.1", port=port)
