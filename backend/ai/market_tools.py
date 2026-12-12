"""Deterministic agricultural market calculation tools & allowlist navigation."""

from typing import Any

try:
    from ML_MODULE.predict import predict_price as _ml_predict_price
except Exception:
    _ml_predict_price = None

MARKETS = ["Davanagere", "Bengaluru", "Mysuru"]
_ML_MARKET_MAP = {
    "davanagere": "Davangere",
    "davangere": "Davangere",
    "chikkamagalore": "Chikkamagalore",
    "chikkamagaluru": "Chikkamagalore",
    "chikmagalur": "Chikkamagalore",
    "mysuru": "Mysore (Bandipalya)",
    "mysore": "Mysore (Bandipalya)",
    "mysore (bandipalya)": "Mysore (Bandipalya)",
}
COMMODITIES = ["Tomato", "Onion"]
NAV_PAGES = [
    "overview",
    "data-management",
    "price-forecasting",
    "supply-demand",
    "market-recommendation",
    "what-if",
]

MODAL_PRICES = {
    "Tomato": {"Davanagere": 2450, "Bengaluru": 2780, "Mysuru": 2610},
    "Onion": {"Davanagere": 1900, "Bengaluru": 2050, "Mysuru": 2120},
}

EXPECTED_ARRIVALS_Q = {
    "Tomato": {"Davanagere": 1200, "Bengaluru": 860, "Mysuru": 1000},
    "Onion": {"Davanagere": 1250, "Bengaluru": 910, "Mysuru": 1050},
}

BASE_DEMAND_Q = 1000
OPENING_STOCK_Q = 100
TARGET_CLOSING_STOCK_Q = 100

HISTORICAL_OFFSETS = [-420, -350, -375, -235, -290, -200, -180, -240, -90, -65, -165, -85, 0]
FORECAST_OFFSETS = [45, 28, 90, 65, 105, 155, 130]
DISTANCE_MATRIX_KM = [
    [0, 265, 310],
    [265, 0, 145],
    [310, 145, 0],
]


def getCurrentMarketPrice(commodity: str, market: str) -> dict[str, Any]:
    price = MODAL_PRICES.get(commodity, MODAL_PRICES["Tomato"]).get(market, 2450)
    return {
        "commodity": commodity,
        "market": market,
        "modal_price_rs_per_q": price,
        "last_sample_date": "13 June",
        "data_type": "Illustrative Demo",
    }


def getHistoricalPrices(commodity: str, market: str) -> list[dict[str, Any]]:
    modal = getCurrentMarketPrice(commodity, market)["modal_price_rs_per_q"]
    return [
        {"date": f"Jun {idx + 1}", "price_rs_per_q": modal + off}
        for idx, off in enumerate(HISTORICAL_OFFSETS)
    ]


def getPriceForecast(
    commodity: str,
    market: str,
    horizon_days: int = 7,
    model: str = "ARIMA",
) -> dict[str, Any]:
    h = horizon_days if horizon_days in (3, 5, 7) else 7
    ml_market = _ML_MARKET_MAP.get(market.strip().lower())
    if _ml_predict_price is not None and ml_market is not None and commodity in ("Tomato", "Onion"):
        try:
            res = _ml_predict_price(commodity=commodity, market=ml_market, days=h, model=model)
            prices = res["predicted_prices"]
            base = prices[0] if prices else 0.0
            cards = [
                {
                    "date": dt,
                    "predicted_price_rs_per_q": round(p, 2),
                    "delta_rs": round(p - base, 2),
                    "delta_pct": round(((p - base) / base) * 100, 2) if base else 0.0,
                }
                for dt, p in zip(res["dates"], prices)
            ]
            return {
                "commodity": commodity,
                "market": ml_market,
                "model": model,
                "as_of": res["as_of"],
                "horizon_days": h,
                "forecast_days": cards,
                "source": "ML_MODULE historical forecast (Jan 1-7, 2025)",
            }
        except Exception:
            pass

    modal = getCurrentMarketPrice(commodity, market)["modal_price_rs_per_q"]
    cards = []
    for i in range(h):
        off = FORECAST_OFFSETS[i]
        pred = modal + off
        cards.append(
            {
                "date": f"Jun {14 + i}",
                "predicted_price_rs_per_q": pred,
                "delta_rs": off,
                "delta_pct": round((off / modal) * 100, 2) if modal else 0.0,
            }
        )
    return {
        "commodity": commodity,
        "market": market,
        "horizon_days": h,
        "mae_rs_per_q": 48,
        "rmse_rs_per_q": 63,
        "forecast_days": cards,
        "note": "Forecast unavailable for this market in 2023-2024 ML models; showing illustrative demo offsets.",
    }


def getSupplyDemand(
    commodity: str,
    market: str,
    arrivals_delta_pct: float = 0.0,
    demand_delta_pct: float = 0.0,
) -> dict[str, Any]:
    base_arrivals = EXPECTED_ARRIVALS_Q.get(commodity, EXPECTED_ARRIVALS_Q["Tomato"]).get(market, 1200)
    arrivals = base_arrivals * (1.0 + arrivals_delta_pct / 100.0)
    demand = BASE_DEMAND_Q * (1.0 + demand_delta_pct / 100.0)
    supply = arrivals + OPENING_STOCK_Q
    req = demand + TARGET_CLOSING_STOCK_Q
    mismatch = supply - req
    mismatch_pct = (100.0 * mismatch / req) if req != 0 else 0.0
    status = "Balanced" if abs(mismatch) < 1e-9 else ("Surplus" if mismatch > 0 else "Shortage")
    return {
        "commodity": commodity,
        "market": market,
        "expected_arrivals_q": round(arrivals, 2),
        "estimated_demand_q": round(demand, 2),
        "opening_stock_q": OPENING_STOCK_Q,
        "target_closing_stock_q": TARGET_CLOSING_STOCK_Q,
        "available_supply_q": round(supply, 2),
        "net_requirement_q": round(req, 2),
        "mismatch_q": round(mismatch, 2),
        "mismatch_pct": round(mismatch_pct, 2),
        "status": status,
    }


def calculateTransportCost(
    origin: str,
    destination: str,
    quantity_quintals: float = 10.0,
    rate_rs_per_tonne_km: float = 4.0,
) -> dict[str, Any]:
    i = MARKETS.index(origin) if origin in MARKETS else 0
    j = MARKETS.index(destination) if destination in MARKETS else 0
    distance_km = DISTANCE_MATRIX_KM[i][j]
    tonnes = quantity_quintals / 10.0
    cost = distance_km * rate_rs_per_tonne_km * tonnes
    return {
        "origin": origin,
        "destination": destination,
        "distance_km": distance_km,
        "tonnes": tonnes,
        "transport_cost_rs": round(cost, 2),
    }


def calculateNetRevenue(
    commodity: str,
    origin: str,
    destination: str,
    quantity_quintals: float = 10.0,
    rate_rs_per_tonne_km: float = 4.0,
) -> dict[str, Any]:
    price = getCurrentMarketPrice(commodity, destination)["modal_price_rs_per_q"]
    gross = price * quantity_quintals
    t_info = calculateTransportCost(origin, destination, quantity_quintals, rate_rs_per_tonne_km)
    net = gross - t_info["transport_cost_rs"]
    return {
        "destination": destination,
        "price_rs_per_q": price,
        "distance_km": t_info["distance_km"],
        "gross_revenue_rs": round(gross, 2),
        "transport_cost_rs": t_info["transport_cost_rs"],
        "net_revenue_rs": round(net, 2),
    }


def compareMarkets(
    commodity: str,
    origin: str,
    quantity_quintals: float = 10.0,
    rate_rs_per_tonne_km: float = 4.0,
) -> list[dict[str, Any]]:
    rows = [
        calculateNetRevenue(commodity, origin, dest, quantity_quintals, rate_rs_per_tonne_km)
        for dest in MARKETS
    ]
    rows.sort(key=lambda r: (-r["net_revenue_rs"], r["distance_km"]))
    return rows


def runWhatIfSimulation(
    commodity: str,
    market: str,
    arrivals_delta_pct: float = 0.0,
    demand_delta_pct: float = 0.0,
) -> dict[str, Any]:
    return {
        "baseline": getSupplyDemand(commodity, market, 0.0, 0.0),
        "simulated": getSupplyDemand(commodity, market, arrivals_delta_pct, demand_delta_pct),
        "note": "Simulation evaluates supply-demand balance only; it does not predict prices.",
    }


def getDatasetSummary(dashboard_context: dict[str, Any]) -> dict[str, Any]:
    csv_summary = dashboard_context.get("csvSummary")
    if csv_summary:
        return {"uploaded_csv": csv_summary, "demo_records_count": 2450}
    return {
        "uploaded_csv": None,
        "demo_records_count": 2450,
        "note": "No user-approved uploaded CSV summary shared; using illustrative demo dataset.",
    }


def explainCurrentChart(dashboard_context: dict[str, Any]) -> str:
    page = dashboard_context.get("activePage", "overview")
    commodity = dashboard_context.get("commodity", "Tomato")
    market = dashboard_context.get("market", "Davanagere")
    horizon = dashboard_context.get("horizonDays", 7)
    return (
        f"Active page '{page}' shows {commodity} in {market} with a {horizon}-day "
        "illustrative forecast horizon connected at the Jun 13 sample boundary."
    )


def build_allowlist_actions(message: str) -> list[dict[str, Any]]:
    """Controlled allowlist of safe UI navigation commands."""
    q = message.lower()
    actions: list[dict[str, Any]] = []
    if any(w in q for w in ("open", "go to", "show", "switch", "navigate", "set")):
        if "forecast" in q:
            actions.append({"type": "navigate", "payload": {"page": "price-forecasting"}})
        elif "supply" in q or "demand" in q:
            actions.append({"type": "navigate", "payload": {"page": "supply-demand"}})
        elif "compare" in q or "recommendation" in q:
            actions.append({"type": "navigate", "payload": {"page": "market-recommendation"}})
        elif "simulation" in q or "what-if" in q:
            actions.append({"type": "navigate", "payload": {"page": "what-if"}})
        elif "data" in q or "csv" in q:
            actions.append({"type": "navigate", "payload": {"page": "data-management"}})
        elif "overview" in q or "dashboard" in q:
            actions.append({"type": "navigate", "payload": {"page": "overview"}})

        for c in COMMODITIES:
            if c.lower() in q:
                actions.append({"type": "set_commodity", "payload": {"commodity": c}})
                break
        for m in MARKETS:
            if m.lower() in q:
                actions.append({"type": "set_market", "payload": {"market": m}})
                break
        if "seven" in q or "7 day" in q or "7-day" in q:
            actions.append({"type": "set_horizon", "payload": {"horizon": 7}})
        elif "five" in q or "5 day" in q or "5-day" in q:
            actions.append({"type": "set_horizon", "payload": {"horizon": 5}})
        elif "three" in q or "3 day" in q or "3-day" in q:
            actions.append({"type": "set_horizon", "payload": {"horizon": 3}})
    return actions
