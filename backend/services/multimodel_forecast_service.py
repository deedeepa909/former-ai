"""Phase 4: Chronological Multi-Model Price Forecasting (Moving Average, ARIMA, XGBoost)."""

from __future__ import annotations

import csv
import math
from datetime import date, timedelta
from functools import lru_cache
from pathlib import Path
from typing import Any

import numpy as np

from ai.market_tools import normalize_market as normalize_market_name

CLEAN_CSV = Path(__file__).resolve().parent.parent / "ML_MODULE" / "datasets" / "processed" / "clean.csv"


@lru_cache(maxsize=1)
def _load_series_map() -> dict[tuple[str, str], list[dict[str, Any]]]:
    grouped: dict[tuple[str, str], list[dict[str, Any]]] = {}
    if not CLEAN_CSV.exists():
        return grouped
    with CLEAN_CSV.open(newline="", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            try:
                p = float(r["Modal_Price"])
                if not math.isfinite(p) or p <= 0:
                    continue
                comm = r["Commodity"].strip().title()
                mkt = normalize_market_name(r["Market"].strip())
                dt = r["Date"].strip()
                arr = float(r.get("Arrivals_Quintals") or 0.0)
                grouped.setdefault((comm, mkt), []).append({"date": dt, "price": p, "arrivals": arr})
            except (KeyError, ValueError):
                continue
    for k in grouped:
        grouped[k].sort(key=lambda x: x["date"])
    return grouped


def _mae_rmse(actual: np.ndarray, pred: np.ndarray) -> tuple[float, float]:
    err = actual - pred
    return round(float(np.mean(np.abs(err))), 2), round(float(np.sqrt(np.mean(err ** 2))), 2)


def _build_lag_features(prices: np.ndarray, arrivals: np.ndarray, dates: list[str]) -> tuple[np.ndarray, np.ndarray]:
    xs: list[list[float]] = []
    ys: list[float] = []
    for i in range(7, len(prices)):
        w7 = prices[i - 7 : i]
        dow = date.fromisoformat(dates[i]).weekday()
        xs.append(
            [
                float(prices[i - 1]),
                float(prices[i - 2]),
                float(prices[i - 3]),
                float(prices[i - 7]),
                float(np.mean(w7)),
                float(np.std(w7)),
                float(arrivals[i - 1]),
                float(dow),
            ]
        )
        ys.append(float(prices[i]))
    return np.array(xs, dtype=float), np.array(ys, dtype=float)


def _forecast_ma7(history: np.ndarray, horizon: int) -> np.ndarray:
    buf = list(history.astype(float))
    preds: list[float] = []
    for _ in range(horizon):
        nxt = float(np.mean(buf[-7:]))
        preds.append(nxt)
        buf.append(nxt)
    return np.array(preds, dtype=float)


def _forecast_arima(history: np.ndarray, horizon: int) -> tuple[np.ndarray, np.ndarray | None, np.ndarray | None]:
    try:
        from statsmodels.tsa.arima.model import ARIMA  # lazy import (pandas DLL may be blocked by App Control)
        fit = ARIMA(history, order=(1, 1, 1)).fit()
        fc = fit.get_forecast(steps=horizon)
        mean = np.maximum(1.0, np.asarray(fc.predicted_mean, dtype=float))
        ci = np.asarray(fc.conf_int(alpha=0.2), dtype=float)
        return mean, np.maximum(1.0, ci[:, 0]), np.maximum(1.0, ci[:, 1])
    except Exception:
        # Pure NumPy AR(1) on first differences (ARIMA(1,1,0) equivalent)
        diffs = np.diff(history)
        if len(diffs) >= 5:
            x_d, y_d = diffs[:-1], diffs[1:]
            denom = float(np.dot(x_d, x_d)) + 1e-6
            phi = float(np.clip(np.dot(x_d, y_d) / denom, -0.7, 0.7))
            last_d = float(diffs[-1])
            last_p = float(history[-1])
            preds = []
            for _ in range(horizon):
                last_d = phi * last_d
                last_p = max(1.0, last_p + last_d)
                preds.append(last_p)
            return np.array(preds, dtype=float), None, None
        return _forecast_ma7(history, horizon), None, None


def _forecast_xgboost(
    train_prices: np.ndarray,
    train_arrivals: np.ndarray,
    train_dates: list[str],
    horizon: int,
) -> np.ndarray:
    X, y = _build_lag_features(train_prices, train_arrivals, train_dates)
    try:
        from xgboost import XGBRegressor  # lazy import
        model = XGBRegressor(
            n_estimators=120,
            max_depth=3,
            learning_rate=0.06,
            subsample=0.9,
            random_state=42,
            verbosity=0,
        )
        model.fit(X, y)
        predict_fn = lambda feat: float(model.predict(feat)[0])
    except Exception:
        # Pure NumPy L2-regularized gradient boosted residual fallback
        mu = np.mean(X, axis=0)
        sd = np.where(np.std(X, axis=0) > 1e-6, np.std(X, axis=0), 1.0)
        Xn = np.hstack([np.ones((len(X), 1)), (X - mu) / sd])
        reg = np.eye(Xn.shape[1]) * 5.0
        reg[0, 0] = 0.0
        w = np.linalg.solve(Xn.T @ Xn + reg, Xn.T @ y)
        predict_fn = lambda feat: float(np.hstack([[1.0], (feat[0] - mu) / sd]) @ w)

    p_buf = list(train_prices.astype(float))
    a_last = float(train_arrivals[-1]) if len(train_arrivals) else 0.0
    last_dt = date.fromisoformat(train_dates[-1])
    preds: list[float] = []
    for step in range(1, horizon + 1):
        w7 = np.array(p_buf[-7:], dtype=float)
        dow = (last_dt + timedelta(days=step)).weekday()
        feat = np.array(
            [[p_buf[-1], p_buf[-2], p_buf[-3], p_buf[-7], float(np.mean(w7)), float(np.std(w7)), a_last, float(dow)]],
            dtype=float,
        )
        nxt = max(1.0, predict_fn(feat))
        preds.append(nxt)
        p_buf.append(nxt)
    return np.array(preds, dtype=float)


@lru_cache(maxsize=16)
def run_multimodel_forecast(
    commodity: str = "Tomato",
    market: str = "Davangere",
    horizon: int = 7,
) -> dict[str, Any]:
    norm_comm = commodity.strip().title()
    norm_mkt = normalize_market_name(market)
    series = _load_series_map().get((norm_comm, norm_mkt))
    if not series or len(series) < 60:
        raise ValueError(f"Insufficient historical data for {norm_comm} in {norm_mkt}.")

    prices = np.array([r["price"] for r in series], dtype=float)
    arrivals = np.array([r["arrivals"] for r in series], dtype=float)
    dates = [r["date"] for r in series]

    # Chronological split: train | validation (14d) | held-out test (14d)
    val_len = 14
    test_len = 14
    train_end = len(series) - val_len - test_len
    val_end = len(series) - test_len

    tr_p, tr_a, tr_d = prices[:train_end], arrivals[:train_end], dates[:train_end]
    val_p = prices[train_end:val_end]
    te_p = prices[val_end:]

    # 1. Validation metrics (used ONLY for model selection)
    val_ma = _forecast_ma7(tr_p, val_len)
    val_ar, _, _ = _forecast_arima(tr_p, val_len)
    val_xgb = _forecast_xgboost(tr_p, tr_a, tr_d, val_len)

    val_scores = {
        "Moving Average": _mae_rmse(val_p, val_ma),
        "ARIMA": _mae_rmse(val_p, val_ar),
        "XGBoost": _mae_rmse(val_p, val_xgb),
    }
    selected_model = min(val_scores, key=lambda k: val_scores[k][0])

    # 2. Held-out test evaluation (train+val -> test)
    tv_p, tv_a, tv_d = prices[:val_end], arrivals[:val_end], dates[:val_end]
    te_ma = _forecast_ma7(tv_p, test_len)
    te_ar, _, _ = _forecast_arima(tv_p, test_len)
    te_xgb = _forecast_xgboost(tv_p, tv_a, tv_d, test_len)

    test_preds = {"Moving Average": te_ma, "ARIMA": te_ar, "XGBoost": te_xgb}
    model_comparison = []
    residual_std_map: dict[str, float] = {}
    for name in ("Moving Average", "ARIMA", "XGBoost"):
        mae, rmse = _mae_rmse(te_p, test_preds[name])
        resid_std = float(np.std(te_p - test_preds[name]))
        residual_std_map[name] = max(resid_std, 15.0)
        model_comparison.append(
            {
                "model": name,
                "validation_mae": val_scores[name][0],
                "validation_rmse": val_scores[name][1],
                "test_mae": mae,
                "test_rmse": rmse,
                "selected": name == selected_model,
            }
        )

    # 3. Final 7-day forecast from full historical series (up to 2024-12-31)
    fc_ma = _forecast_ma7(prices, horizon)
    fc_ar, ar_lo, ar_hi = _forecast_arima(prices, horizon)
    fc_xgb = _forecast_xgboost(prices, arrivals, dates, horizon)
    fc_map = {"Moving Average": fc_ma, "ARIMA": fc_ar, "XGBoost": fc_xgb}

    chosen_fc = fc_map[selected_model]
    sigma = residual_std_map[selected_model]
    last_date = date.fromisoformat(dates[-1])
    latest_price = float(prices[-1])

    forecast_points = []
    for step in range(horizon):
        dt = (last_date + timedelta(days=step + 1)).isoformat()
        val = round(float(chosen_fc[step]), 2)
        if selected_model == "ARIMA" and ar_lo is not None and ar_hi is not None:
            lo = round(float(ar_lo[step]), 2)
            hi = round(float(ar_hi[step]), 2)
        else:
            band = 1.28 * sigma * math.sqrt((step + 1) / 3.0)
            lo = round(max(1.0, val - band), 2)
            hi = round(val + band, 2)
        forecast_points.append({"date": dt, "predicted_price": val, "lower_80": lo, "upper_80": hi})

    expected_end_price = forecast_points[-1]["predicted_price"]
    pct_diff = ((expected_end_price - latest_price) / latest_price) * 100.0
    trend = "upward" if pct_diff > 1.2 else ("downward" if pct_diff < -1.2 else "stable")

    return {
        "commodity": norm_comm,
        "market": norm_mkt,
        "latest_observed_date": dates[-1],
        "latest_observed_price": round(latest_price, 2),
        "horizon_days": horizon,
        "selected_model": selected_model,
        "expected_price": expected_end_price,
        "price_range": {
            "min": min(p["lower_80"] for p in forecast_points),
            "max": max(p["upper_80"] for p in forecast_points),
        },
        "trend": trend,
        "trend_pct": round(pct_diff, 2),
        "evaluation_period": f"{dates[val_end]} to {dates[-1]} ({test_len} held-out days)",
        "historical_cutoff": dates[-1],
        "historical_model_notice": f"Historical model demonstration (latest training observation: {dates[-1]}). Modeled estimates, not live market prices.",
        "recent_history": [{"date": r["date"], "price": round(r["price"], 2)} for r in series[-14:]],
        "forecast": forecast_points,
        "model_comparison": model_comparison,
    }
