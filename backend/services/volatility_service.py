"""Price volatility, model comparison, and imported-dataset forecasting engine."""

from __future__ import annotations

import csv
import math
from pathlib import Path
from typing import Any

from services.dataset_service import get_dataset_records, get_synthetic_records

ML_DIR = Path(__file__).resolve().parent.parent / "ML_MODULE"
CLEAN_CSV = ML_DIR / "datasets" / "processed" / "clean.csv"
METRICS_CSV = ML_DIR / "model_metrics.csv"


def _load_bundled_series(commodity: str, market: str) -> list[dict[str, Any]]:
    if not CLEAN_CSV.exists():
        return []
    rows: list[dict[str, Any]] = []
    with CLEAN_CSV.open(newline="", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            if r.get("Commodity") == commodity and r.get("Market") == market:
                arr_raw = (r.get("Arrival_Quantity") or "").strip()
                rows.append(
                    {
                        "date": r["Date"],
                        "modal_price": float(r["Modal_Price"]),
                        "arrivals_q": float(arr_raw) if arr_raw else None,
                    }
                )
    rows.sort(key=lambda x: x["date"])
    return rows


def compute_volatility(
    commodity: str,
    market: str,
    window: int = 7,
    dataset_id: str = "bundled",
) -> dict[str, Any]:
    if dataset_id == "bundled":
        series = _load_bundled_series(commodity, market)
    elif dataset_id == "synthetic":
        raw, _ = get_synthetic_records(commodity=commodity, market=market, impute=True)
        series = [
            {"date": r["date"], "modal_price": r["modal_price_inr_per_q"], "arrivals_q": r["arrivals_q"]}
            for r in raw
        ]
    else:
        raw = get_dataset_records(dataset_id, commodity=commodity, market=market)
        series = [
            {"date": r["date"], "modal_price": r["modal_price_inr_per_q"], "arrivals_q": r["arrivals_q"]}
            for r in raw
        ]

    if len(series) < 2:
        raise ValueError(f"Insufficient observations for volatility ({len(series)} rows).")

    returns: list[float] = []
    daily_points: list[dict[str, Any]] = []
    for idx, pt in enumerate(series):
        pct_change = 0.0
        if idx > 0 and series[idx - 1]["modal_price"] > 0:
            pct_change = ((pt["modal_price"] - series[idx - 1]["modal_price"]) / series[idx - 1]["modal_price"]) * 100.0
            returns.append(pct_change)
        window_slice = [s["modal_price"] for s in series[max(0, idx - window + 1) : idx + 1]]
        w_mean = sum(window_slice) / len(window_slice)
        w_var = sum((x - w_mean) ** 2 for x in window_slice) / len(window_slice)
        daily_points.append(
            {
                "date": pt["date"],
                "modal_price": round(pt["modal_price"], 2),
                "daily_pct_change": round(pct_change, 2),
                "rolling_mean": round(w_mean, 2),
                "rolling_std": round(math.sqrt(w_var), 2),
            }
        )

    recent_returns = returns[-window:] if len(returns) >= window else returns
    r_mean = sum(recent_returns) / len(recent_returns) if recent_returns else 0.0
    r_var = (
        sum((x - r_mean) ** 2 for x in recent_returns) / len(recent_returns)
        if recent_returns
        else 0.0
    )
    volatility_pct = math.sqrt(r_var)

    largest_drop = min(returns) if returns else 0.0
    first_w = daily_points[-min(len(daily_points), window)]["modal_price"]
    last_p = daily_points[-1]["modal_price"]
    trend = "Stable"
    if first_w > 0:
        net_move = ((last_p - first_w) / first_w) * 100.0
        if net_move > 2.0:
            trend = "Rising"
        elif net_move < -2.0:
            trend = "Falling"

    # Explicit thresholds on 7-day daily return standard deviation
    if volatility_pct < 3.0:
        level = "Low volatility"
    elif volatility_pct <= 7.0:
        level = "Moderate volatility"
    else:
        level = "High volatility"

    return {
        "commodity": commodity,
        "market": market,
        "dataset_id": dataset_id,
        "window_days": window,
        "observations": len(series),
        "as_of": series[-1]["date"],
        "seven_day_volatility_pct": round(volatility_pct, 2),
        "volatility_level": level,
        "largest_observed_drop_pct": round(largest_drop, 2),
        "price_trend": trend,
        "thresholds_note": "Low < 3% daily return std dev; Moderate 3%-7%; High > 7%. Historical volatility only, not a predicted crash.",
        "series": daily_points[-30:],
    }


def get_model_comparison() -> list[dict[str, Any]]:
    if not METRICS_CSV.exists():
        return []
    rows = list(csv.DictReader(METRICS_CSV.open(newline="", encoding="utf-8")))
    naive_map: dict[tuple[str, str], tuple[float, float]] = {}
    for r in rows:
        if r["model"] == "Naive":
            naive_map[(r["commodity"], r["market"])] = (float(r["MAE"]), float(r["RMSE"]))

    best_mae_by_pair: dict[tuple[str, str], float] = {}
    for r in rows:
        key = (r["commodity"], r["market"])
        mae = float(r["MAE"])
        if key not in best_mae_by_pair or mae < best_mae_by_pair[key]:
            best_mae_by_pair[key] = mae

    enriched: list[dict[str, Any]] = []
    for r in rows:
        key = (r["commodity"], r["market"])
        mae = float(r["MAE"])
        rmse = float(r["RMSE"])
        naive_mae, naive_rmse = naive_map.get(key, (mae, rmse))
        if naive_mae > 0:
            improvement_pct = ((naive_mae - mae) / naive_mae) * 100.0
        else:
            improvement_pct = 0.0
        enriched.append(
            {
                "commodity": r["commodity"],
                "market": r["market"],
                "model": r["model"],
                "horizon_days": 7,
                "training_cutoff": "2024-12-31",
                "evaluation_period": "Sep-Dec 2024 expanding-window",
                "N": int(r["N"]),
                "MAE": round(mae, 2),
                "RMSE": round(rmse, 2),
                "naive_MAE": round(naive_mae, 2),
                "naive_RMSE": round(naive_rmse, 2),
                "improvement_pct": round(improvement_pct, 2),
                "is_best": abs(mae - best_mae_by_pair.get(key, mae)) < 1e-6,
            }
        )
    return enriched


def forecast_imported_dataset(
    dataset_id: str,
    commodity: str,
    market: str,
    days: int = 7,
    model: str = "MA7",
) -> dict[str, Any]:
    if days < 1 or days > 7:
        raise ValueError("Choose 1 to 7 days.")
    records = get_dataset_records(dataset_id, commodity=commodity, market=market)
    if len(records) < 8:
        raise ValueError(
            f"Insufficient history for {commodity} in {market}: found {len(records)} rows, need at least 8 chronological rows."
        )

    prices = [float(r["modal_price_inr_per_q"]) for r in records]
    dates = [r["date"] for r in records]

    # Chronological held-out evaluation on last min(5, len // 4) points
    holdout_n = min(5, max(2, len(prices) // 4))
    train_p = prices[:-holdout_n]
    test_p = prices[-holdout_n:]

    naive_errs = [abs(train_p[-1] - actual) for actual in test_p]
    ma7_val = sum(train_p[-7:]) / len(train_p[-7:])
    ma7_errs = [abs(ma7_val - actual) for actual in test_p]

    naive_mae = sum(naive_errs) / len(naive_errs)
    naive_rmse = math.sqrt(sum(e ** 2 for e in naive_errs) / len(naive_errs))
    ma7_mae = sum(ma7_errs) / len(ma7_errs)
    ma7_rmse = math.sqrt(sum(e ** 2 for e in ma7_errs) / len(ma7_errs))

    if model == "Naive":
        pred_val = prices[-1]
        mae, rmse = naive_mae, naive_rmse
    elif model == "MA7":
        pred_val = sum(prices[-7:]) / len(prices[-7:])
        mae, rmse = ma7_mae, ma7_rmse
    else:
        raise ValueError("Imported datasets support Naive and MA7 models.")

    from datetime import date, timedelta

    last_dt = date.fromisoformat(dates[-1])
    fc_dates = [(last_dt + timedelta(days=i)).isoformat() for i in range(1, days + 1)]
    fc_prices = [round(pred_val, 2) for _ in range(days)]

    improvement = ((naive_mae - mae) / naive_mae) * 100.0 if naive_mae > 0 else 0.0

    return {
        "dataset_id": dataset_id,
        "commodity": commodity,
        "market": market,
        "model": model,
        "as_of": dates[-1],
        "dates": fc_dates,
        "predicted_prices": fc_prices,
        "unit": "INR/quintal",
        "interval95": None,
        "historical": False,
        "uses_arrivals": False,
        "evaluation": {
            "N": holdout_n,
            "MAE": round(mae, 2),
            "RMSE": round(rmse, 2),
            "naive_MAE": round(naive_mae, 2),
            "naive_RMSE": round(naive_rmse, 2),
            "improvement_pct": round(improvement, 2),
        },
    }
