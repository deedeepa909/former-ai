"""Unified AgriPulse AI FastAPI Backend (ML + AGMARKNET + Gemini + RAG) on port 8000."""

import csv
import os
from pathlib import Path
from dotenv import load_dotenv
from fastapi import HTTPException

load_dotenv(Path(__file__).resolve().parent / ".env")

from mandi_api import app  # noqa: E402  (includes api.py routes, CORS, and /market-prices)
from ai.routes import router as ai_router  # noqa: E402

DATA_CSV = Path(__file__).resolve().parent / "ML_MODULE" / "datasets" / "processed" / "clean.csv"

_DATASET_TOTAL_ROWS: int | None = None


def _get_dataset_total_rows() -> int:
    global _DATASET_TOTAL_ROWS
    if _DATASET_TOTAL_ROWS is not None:
        return _DATASET_TOTAL_ROWS
    if not DATA_CSV.exists():
        _DATASET_TOTAL_ROWS = 0
        return 0
    with DATA_CSV.open(newline="", encoding="utf-8") as f:
        _DATASET_TOTAL_ROWS = sum(1 for _ in csv.DictReader(f))
    return _DATASET_TOTAL_ROWS


@app.get("/historical")
def historical(
    commodity: str = "Onion",
    market: str = "Davangere",
    days: int = 14,
):
    """Return actual historical price observations from clean.csv for the requested pair."""
    if commodity not in ("Tomato", "Onion"):
        raise HTTPException(422, "Choose Tomato or Onion")
    if days < 1 or days > 60:
        raise HTTPException(422, "Choose 1 to 60 days")
    if not DATA_CSV.exists():
        raise HTTPException(500, "Historical dataset not found")

    rows = []
    with DATA_CSV.open(newline="", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            if r.get("Commodity") == commodity and r.get("Market") == market:
                arr_raw = (r.get("Arrival_Quantity") or "").strip()
                rows.append(
                    {
                        "date": r["Date"],
                        "modal_price": float(r["Modal_Price"]),
                        "arrival_quantity_q": float(arr_raw) if arr_raw else None,
                    }
                )
    if not rows:
        raise HTTPException(422, f"No historical records for {commodity} in {market}")
    rows.sort(key=lambda x: x["date"])
    sliced = rows[-days:]
    return {
        "commodity": commodity,
        "market": market,
        "unit": "INR/quintal",
        "dataset_total_records": _get_dataset_total_rows(),
        "pair_total_records": len(rows),
        "as_of": sliced[-1]["date"],
        "records": sliced,
    }


app.include_router(ai_router)
app.title = "AgriPulse AI Unified Backend (ML + AGMARKNET + Gemini + RAG)"
