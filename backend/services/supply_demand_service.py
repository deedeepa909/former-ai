"""Storage-aware supply-demand mismatch engine and optional redistribution planner."""

from __future__ import annotations

from typing import Any


def analyze_market_balance(
    market: str,
    arrivals_q: float,
    demand_q: float,
    free_storage_q: float,
    opening_stock_q: float = 0.0,
    target_closing_stock_q: float = 0.0,
    use_advanced_stock: bool = False,
    shortage_alert_pct: float = 10.0,
) -> dict[str, Any]:
    if arrivals_q < 0 or demand_q < 0 or free_storage_q < 0 or opening_stock_q < 0 or target_closing_stock_q < 0:
        raise ValueError("Quantities and storage capacity cannot be negative.")

    if use_advanced_stock:
        available_supply = arrivals_q + opening_stock_q
        net_requirement = demand_q + target_closing_stock_q
        raw_gap = available_supply - net_requirement
        denom = net_requirement
    else:
        available_supply = arrivals_q
        net_requirement = demand_q
        raw_gap = arrivals_q - demand_q
        denom = demand_q

    storable_surplus = max(0.0, min(raw_gap, free_storage_q))
    excess_beyond_capacity = max(0.0, raw_gap - free_storage_q)
    shortage = max(0.0, -raw_gap)

    mismatch_pct: float | None = (
        round((raw_gap / denom) * 100.0, 2) if denom > 0 else None
    )

    if free_storage_q > 0:
        storage_utilization_pct = round(min(100.0, (storable_surplus / free_storage_q) * 100.0), 2)
    else:
        storage_utilization_pct = 100.0 if raw_gap > 0 else 0.0
    remaining_free_capacity_q = round(max(0.0, free_storage_q - storable_surplus), 2)

    if shortage > 0:
        status = "Shortage"
    elif abs(raw_gap) < 1e-9:
        status = "Balanced"
    elif excess_beyond_capacity > 0:
        status = "Excess Beyond Storage Capacity"
    else:
        status = "Surplus Within Storage Capacity"

    shortage_risk = "High" if (mismatch_pct is not None and mismatch_pct <= -shortage_alert_pct) else ("Moderate" if shortage > 0 else "Low")
    wastage_risk = "High" if excess_beyond_capacity > 0 else ("Low" if storable_surplus > 0 else "None")
    price_pressure = "Downward pressure risk" if excess_beyond_capacity > 0 else ("Upward pressure risk" if shortage > 0 else "Neutral")

    if status == "Excess Beyond Storage Capacity":
        explanation = (
            f"The market expects {round(raw_gap, 1)} q more than net requirement. "
            f"Available storage absorbs {round(storable_surplus, 1)} q; the remaining "
            f"{round(excess_beyond_capacity, 1)} q may face wastage or downward price pressure."
        )
    elif status == "Surplus Within Storage Capacity":
        explanation = (
            f"Surplus of {round(raw_gap, 1)} q is fully absorbed by {round(free_storage_q, 1)} q free storage "
            f"({remaining_free_capacity_q} q capacity remaining)."
        )
    elif status == "Shortage":
        explanation = f"Net requirement exceeds supply by {round(shortage, 1)} q."
    else:
        explanation = "Supply matches net requirement with zero surplus or shortage."

    return {
        "market": market,
        "arrivals_q": round(arrivals_q, 2),
        "demand_q": round(demand_q, 2),
        "free_storage_q": round(free_storage_q, 2),
        "opening_stock_q": round(opening_stock_q, 2),
        "target_closing_stock_q": round(target_closing_stock_q, 2),
        "available_supply_q": round(available_supply, 2),
        "net_requirement_q": round(net_requirement, 2),
        "raw_gap_q": round(raw_gap, 2),
        "storable_surplus_q": round(storable_surplus, 2),
        "excess_beyond_capacity_q": round(excess_beyond_capacity, 2),
        "shortage_q": round(shortage, 2),
        "mismatch_pct": mismatch_pct,
        "storage_utilization_pct": storage_utilization_pct,
        "remaining_free_capacity_q": remaining_free_capacity_q,
        "status": status,
        "shortage_risk": shortage_risk,
        "wastage_risk": wastage_risk,
        "price_pressure": price_pressure,
        "explanation": explanation,
    }


def plan_redistribution(
    balances: list[dict[str, Any]],
    distances_km: dict[str, dict[str, float]],
    rate_per_tonne_km: float = 4.0,
    max_budget_rs: float | None = None,
) -> dict[str, Any]:
    """Greedy lowest-transport-cost heuristic pairing excess markets with shortage markets."""
    surpluses = [
        {"market": b["market"], "avail": float(b["excess_beyond_capacity_q"] or b["storable_surplus_q"])}
        for b in balances
        if (b["excess_beyond_capacity_q"] > 0 or b["raw_gap_q"] > 0)
    ]
    deficits = [
        {"market": b["market"], "need": float(b["shortage_q"])}
        for b in balances
        if b["shortage_q"] > 0
    ]

    pairs: list[tuple[float, dict[str, Any], dict[str, Any]]] = []
    for s in surpluses:
        for d in deficits:
            dist = distances_km.get(s["market"], {}).get(d["market"], 200.0)
            cost_per_q = (dist * rate_per_tonne_km) / 10.0
            pairs.append((cost_per_q, s, d))
    pairs.sort(key=lambda x: x[0])

    transfers: list[dict[str, Any]] = []
    remaining_budget = max_budget_rs if max_budget_rs is not None else float("inf")

    for cost_per_q, s, d in pairs:
        if s["avail"] <= 0 or d["need"] <= 0:
            continue
        qty = min(s["avail"], d["need"])
        if cost_per_q > 0 and remaining_budget < float("inf"):
            qty = min(qty, remaining_budget / cost_per_q)
        if qty <= 0.01:
            continue
        est_cost = qty * cost_per_q
        s["avail"] -= qty
        d["need"] -= qty
        remaining_budget -= est_cost
        transfers.append(
            {
                "source_market": s["market"],
                "destination_market": d["market"],
                "suggested_quantity_q": round(qty, 2),
                "transport_cost_per_q": round(cost_per_q, 2),
                "estimated_transport_cost_rs": round(est_cost, 2),
                "remaining_source_excess_q": round(s["avail"], 2),
                "remaining_destination_shortage_q": round(d["need"], 2),
            }
        )

    return {
        "mode": "Simulated Heuristic (Lowest Transport Cost First)",
        "transfers": transfers,
        "note": "Simulated recommendation only; no dispatch or transport is initiated.",
    }
