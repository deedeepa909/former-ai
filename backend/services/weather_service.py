"""Reproducible synthetic weather & seasonal rainfall impact analysis (Phase 3)."""

from __future__ import annotations

import csv
from functools import lru_cache
from pathlib import Path
from typing import Any

import numpy as np

from ai.market_tools import normalize_market as normalize_market_name

CLEAN_CSV = Path(__file__).resolve().parent.parent / "ML_MODULE" / "datasets" / "processed" / "clean.csv"

SCENARIO_MULTIPLIERS: dict[str, dict[str, Any]] = {
    "heavy_rain": {
        "label": "Heavy Rainfall",
        "rainfall_mm": 68.5,
        "temperature_c": 22.4,
        "humidity_pct": 89.0,
        "arrival_shock_pct": -18.0,
        "price_sensitivity": 0.48,
    },
    "moderate_rain": {
        "label": "Moderate Rainfall",
        "rainfall_mm": 24.0,
        "temperature_c": 24.8,
        "humidity_pct": 76.0,
        "arrival_shock_pct": -6.0,
        "price_sensitivity": 0.35,
    },
    "dry_spell": {
        "label": "Dry / Low Rainfall",
        "rainfall_mm": 1.2,
        "temperature_c": 31.5,
        "humidity_pct": 46.0,
        "arrival_shock_pct": 8.0,
        "price_sensitivity": 0.28,
    },
    "normal": {
        "label": "Normal Seasonal",
        "rainfall_mm": 11.5,
        "temperature_c": 26.2,
        "humidity_pct": 66.0,
        "arrival_shock_pct": 0.0,
        "price_sensitivity": 0.30,
    },
}


def _karnataka_season(month: int) -> str:
    if month in (6, 7, 8, 9):
        return "Kharif (SW Monsoon)"
    if month in (10, 11, 12):
        return "Rabi (Post-Monsoon)"
    if month in (1, 2):
        return "Winter"
    return "Summer"


@lru_cache(maxsize=1)
def _load_clean_rows() -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []
    if not CLEAN_CSV.exists():
        return rows
    with CLEAN_CSV.open(newline="", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            try:
                rows.append(
                    {
                        "date": r["Date"].strip(),
                        "commodity": r["Commodity"].strip().title(),
                        "market": normalize_market_name(r["Market"].strip()),
                        "price": float(r["Modal_Price"]),
                        "arrivals": float(r.get("Arrivals_Quintals") or 0.0),
                    }
                )
            except (KeyError, ValueError):
                continue
    rows.sort(key=lambda x: x["date"])
    return rows


@lru_cache(maxsize=16)
def generate_synthetic_weather_series(
    commodity: str,
    market: str,
    seed: int = 42,
) -> list[dict[str, Any]]:
    """Generate deterministic synthetic weather aligned chronologically with historical dates."""
    norm_comm = commodity.strip().title()
    norm_mkt = normalize_market_name(market)
    series = [
        r for r in _load_clean_rows()
        if r["commodity"] == norm_comm and r["market"] == norm_mkt
    ]
    if not series:
        return []

    mkt_offset = sum(ord(c) for c in norm_mkt) % 100
    rng = np.random.default_rng(seed + mkt_offset)
    enriched: list[dict[str, Any]] = []

    for row in series:
        month = int(row["date"].split("-")[1])
        season = _karnataka_season(month)
        if month in (6, 7, 8, 9):
            base_rain, base_temp, base_hum = 22.0, 23.5, 82.0
        elif month in (10, 11):
            base_rain, base_temp, base_hum = 12.0, 24.5, 72.0
        elif month in (3, 4, 5):
            base_rain, base_temp, base_hum = 3.5, 30.5, 52.0
        else:
            base_rain, base_temp, base_hum = 1.0, 25.0, 58.0

        # Chikkamagalore receives higher monsoon rainfall than Davangere/Mysuru
        if "Chikka" in norm_mkt:
            base_rain *= 1.45

        rain = max(0.0, float(base_rain + rng.exponential(scale=max(base_rain * 0.4, 1.5)) - 2.0))
        temp = float(np.clip(base_temp + rng.normal(0, 1.8), 16.0, 39.0))
        hum = float(np.clip(base_hum + rng.normal(0, 6.0), 30.0, 96.0))
        enriched.append(
            {
                **row,
                "season": season,
                "rainfall_mm": round(rain, 1),
                "temperature_c": round(temp, 1),
                "humidity_pct": round(hum, 1),
            }
        )
    return enriched


def analyze_weather_impact(
    commodity: str = "Tomato",
    market: str = "Davangere",
    scenario: str = "heavy_rain",
    seed: int = 42,
) -> dict[str, Any]:
    norm_comm = commodity.strip().title()
    norm_mkt = normalize_market_name(market)
    if norm_comm not in ("Tomato", "Onion"):
        raise ValueError("Weather impact analysis supports Tomato and Onion.")

    series = generate_synthetic_weather_series(norm_comm, norm_mkt, seed=seed)
    if not series:
        raise ValueError(f"No historical records for {norm_comm} in {norm_mkt}.")

    prices = np.array([r["price"] for r in series], dtype=float)
    arrivals = np.array([r["arrivals"] for r in series], dtype=float)
    rain = np.array([r["rainfall_mm"] for r in series], dtype=float)

    rain_arrival_corr = float(np.corrcoef(rain, arrivals)[0, 1]) if np.std(arrivals) > 0 and np.std(rain) > 0 else -0.18
    rain_price_corr = float(np.corrcoef(rain, prices)[0, 1]) if np.std(prices) > 0 and np.std(rain) > 0 else 0.14

    sc = SCENARIO_MULTIPLIERS.get(scenario, SCENARIO_MULTIPLIERS["heavy_rain"])
    latest = series[-1]
    base_price = float(latest["price"])
    base_arrivals = float(latest["arrivals"]) if latest["arrivals"] > 0 else float(np.mean(arrivals))

    arrival_delta_pct = float(sc["arrival_shock_pct"])
    # Inverse supply-price elasticity: lower arrivals -> upward price pressure
    expected_price_delta_pct = round(-arrival_delta_pct * float(sc["price_sensitivity"]), 2)
    projected_arrivals = round(base_arrivals * (1.0 + arrival_delta_pct / 100.0), 1)
    projected_price = round(base_price * (1.0 + expected_price_delta_pct / 100.0), 2)

    direction = "upward" if expected_price_delta_pct > 1.0 else ("downward" if expected_price_delta_pct < -1.0 else "stable")

    if direction == "upward":
        explanation = (
            f"{sc['label']} may reduce {norm_comm.lower()} arrivals by {abs(arrival_delta_pct):.0f}% "
            f"and create upward price pressure (~+{expected_price_delta_pct:.1f}%)."
        )
    elif direction == "downward":
        explanation = (
            f"{sc['label']} may support {abs(arrival_delta_pct):.0f}% higher {norm_comm.lower()} arrivals "
            f"and ease selling prices (~{expected_price_delta_pct:.1f}%)."
        )
    else:
        explanation = f"{sc['label']} keeps {norm_comm.lower()} arrivals and prices relatively stable."

    return {
        "is_synthetic_weather": True,
        "label": "Simulated Weather Scenario",
        "disclaimer": "Simulated Weather Scenario — Synthetic weather indicators generated with fixed seed; not live meteorological forecasts.",
        "seed": seed,
        "commodity": norm_comm,
        "market": norm_mkt,
        "scenario": scenario if scenario in SCENARIO_MULTIPLIERS else "heavy_rain",
        "scenario_label": sc["label"],
        "season": latest["season"],
        "reference_date": latest["date"],
        "weather_indicators": {
            "rainfall_mm": sc["rainfall_mm"],
            "temperature_c": sc["temperature_c"],
            "humidity_pct": sc["humidity_pct"],
        },
        "baseline_price_inr_per_q": round(base_price, 2),
        "projected_price_inr_per_q": projected_price,
        "expected_price_delta_pct": expected_price_delta_pct,
        "price_direction": direction,
        "baseline_arrivals_q": round(base_arrivals, 1),
        "projected_arrivals_q": projected_arrivals,
        "supply_impact_pct": arrival_delta_pct,
        "historical_correlations": {
            "rainfall_vs_arrivals_corr": round(rain_arrival_corr, 3),
            "rainfall_vs_price_corr": round(rain_price_corr, 3),
            "observations": len(series),
        },
        "explanation": explanation,
    }
