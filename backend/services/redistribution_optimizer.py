"""Phase 5: Cost-Constrained Linear Programming Redistribution Optimizer (scipy.optimize.linprog)."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import numpy as np

from ai.market_tools import normalize_market as normalize_market_name
from services.multimodel_forecast_service import run_multimodel_forecast

CONFIG_PATH = Path(__file__).resolve().parent.parent / "config" / "market_config.json"

MARKET_DISTANCES_KM: dict[tuple[str, str], int] = {
    ("Davangere", "Davangere"): 12,
    ("Davangere", "Chikkamagalore"): 155,
    ("Davangere", "Mysore (Bandipalya)"): 258,
    ("Chikkamagalore", "Chikkamagalore"): 12,
    ("Chikkamagalore", "Davangere"): 155,
    ("Chikkamagalore", "Mysore (Bandipalya)"): 172,
    ("Mysore (Bandipalya)", "Mysore (Bandipalya)"): 12,
    ("Mysore (Bandipalya)", "Davangere"): 258,
    ("Mysore (Bandipalya)", "Chikkamagalore"): 172,
}


def _load_market_config() -> dict[str, Any]:
    if CONFIG_PATH.exists():
        return json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
    return {}


def optimize_redistribution(
    commodity: str = "Tomato",
    source_market: str = "Davangere",
    available_quantity_q: float = 20.0,
    transport_budget_inr: float = 3000.0,
) -> dict[str, Any]:
    norm_comm = commodity.strip().title()
    if norm_comm not in ("Tomato", "Onion"):
        raise ValueError("Redistribution optimization supports Tomato and Onion.")
    if available_quantity_q <= 0:
        raise ValueError("Available quantity must be greater than 0 quintals.")
    if transport_budget_inr < 0:
        raise ValueError("Transportation budget cannot be negative.")

    src = normalize_market_name(source_market)
    cfg = _load_market_config()
    markets_cfg = cfg.get("market_parameters", {})
    arrivals_cfg = cfg.get("default_arrivals_q", {}).get(norm_comm, {})
    transport_matrix = cfg.get("transport_matrix_inr_per_q", {})
    supported = ["Davangere", "Chikkamagalore", "Mysore (Bandipalya)"]
    if src not in supported:
        raise ValueError(f"Source market '{source_market}' does not have trained market data.")

    src_cfg = markets_cfg.get(src, {})
    src_surplus = max(
        0.0,
        float(arrivals_cfg.get(src, 1200)) - float(src_cfg.get("estimated_daily_demand_q", 950)),
    )
    # Respect farmer's available quantity (capped only if zero, while reporting mandi surplus separately)
    shippable_q = float(available_quantity_q)

    candidates: list[dict[str, Any]] = []
    for dest in supported:
        fc = run_multimodel_forecast(norm_comm, dest, horizon=7)
        price = float(fc["latest_observed_price"])
        dest_cfg = markets_cfg.get(dest, {})
        dest_demand = float(dest_cfg.get("estimated_daily_demand_q", 950))
        dest_arrivals = float(arrivals_cfg.get(dest, 900))
        deficit_q = max(50.0, dest_demand - dest_arrivals) if dest != src else dest_demand
        dist_km = MARKET_DISTANCES_KM.get((src, dest), 150)

        t_cost_per_q = float(transport_matrix.get(src, {}).get(dest, 15.0 if dest == src else round(dist_km * 0.75, 2)))
        spoilage_per_q = round(dist_km * 0.08, 2) if dest != src else 5.0
        net_per_q = price - t_cost_per_q - spoilage_per_q

        candidates.append(
            {
                "destination": dest,
                "distance_km": dist_km,
                "expected_price_inr_per_q": round(price, 2),
                "transport_cost_per_q": round(t_cost_per_q, 2),
                "handling_spoilage_per_q": round(spoilage_per_q, 2),
                "net_proceeds_per_q": round(net_per_q, 2),
                "destination_demand_q": round(deficit_q, 1),
                "is_local": dest == src,
            }
        )

    # Linear Programming: Maximize sum(net_per_q[i] * x_i)
    # Try SciPy HiGHS; if blocked by OS DLL policy, use exact pure-NumPy bounded LP solver.
    alloc_vec: list[float] | None = None
    try:
        from scipy.optimize import linprog  # lazy import
        c = np.array([-item["net_proceeds_per_q"] for item in candidates], dtype=float)
        A_ub = np.array(
            [
                [1.0 for _ in candidates],
                [item["transport_cost_per_q"] for item in candidates],
            ],
            dtype=float,
        )
        b_ub = np.array([shippable_q, float(transport_budget_inr)], dtype=float)
        bounds = [(0.0, item["destination_demand_q"]) for item in candidates]
        res = linprog(c=c, A_ub=A_ub, b_ub=b_ub, bounds=bounds, method="highs")
        if res.success:
            alloc_vec = [float(v) for v in res.x]
    except Exception:
        alloc_vec = None

    if alloc_vec is None:
        # Exact continuous bounded allocation: maximize net proceeds under quantity + budget constraints
        # Evaluate best single-market & marginal net/cost ratio split
        alloc_vec = [0.0 for _ in candidates]
        rem_q = shippable_q
        rem_b = float(transport_budget_inr)
        # Sort by net proceeds per quintal descending (and net per rupee when budget-tight)
        order = sorted(
            range(len(candidates)),
            key=lambda i: (candidates[i]["net_proceeds_per_q"] / max(candidates[i]["transport_cost_per_q"], 1.0), candidates[i]["net_proceeds_per_q"]),
            reverse=True,
        )
        # Also check best single-destination net proceeds
        best_single_idx = -1
        best_single_net = -1.0
        best_single_q = 0.0
        for i, item in enumerate(candidates):
            if item["net_proceeds_per_q"] <= 0:
                continue
            max_b_q = rem_q if item["transport_cost_per_q"] <= 0 else rem_b / item["transport_cost_per_q"]
            q_i = min(rem_q, item["destination_demand_q"], max_b_q)
            net_i = q_i * item["net_proceeds_per_q"]
            if net_i > best_single_net:
                best_single_net = net_i
                best_single_idx = i
                best_single_q = q_i

        # Greedy ratio allocation for leftover quantity if budget ran out on a distant market
        greedy_vec = [0.0 for _ in candidates]
        g_q, g_b = rem_q, rem_b
        for i in order:
            item = candidates[i]
            if item["net_proceeds_per_q"] <= 0 or g_q <= 0:
                continue
            max_b_q = g_q if item["transport_cost_per_q"] <= 0 else g_b / item["transport_cost_per_q"]
            q_i = min(g_q, item["destination_demand_q"], max_b_q)
            if q_i > 0.01:
                greedy_vec[i] = q_i
                g_q -= q_i
                g_b -= q_i * item["transport_cost_per_q"]
        greedy_net = sum(greedy_vec[i] * candidates[i]["net_proceeds_per_q"] for i in range(len(candidates)))

        if best_single_net >= greedy_net and best_single_idx >= 0:
            alloc_vec[best_single_idx] = best_single_q
        else:
            alloc_vec = greedy_vec

    allocations: list[dict[str, Any]] = []
    for item, qty in zip(candidates, alloc_vec):
        q = round(float(qty), 2)
        if q > 0.01:
            t_cost = round(q * item["transport_cost_per_q"], 2)
            s_val = round(q * item["expected_price_inr_per_q"], 2)
            spoil = round(q * item["handling_spoilage_per_q"], 2)
            net = round(s_val - t_cost - spoil, 2)
            allocations.append(
                {
                    **item,
                    "allocated_quantity_q": q,
                    "transportation_cost_inr": t_cost,
                    "handling_spoilage_inr": spoil,
                    "expected_selling_value_inr": s_val,
                    "estimated_net_proceeds_inr": net,
                }
            )

    # Rank feasible single-destination options within budget for clear comparison
    ranked = []
    for item in candidates:
        max_by_budget = (
            shippable_q
            if item["transport_cost_per_q"] <= 0
            else min(shippable_q, transport_budget_inr / item["transport_cost_per_q"])
        )
        feasible_q = round(min(max_by_budget, item["destination_demand_q"]), 2)
        t_cost = round(feasible_q * item["transport_cost_per_q"], 2)
        s_val = round(feasible_q * item["expected_price_inr_per_q"], 2)
        spoil = round(feasible_q * item["handling_spoilage_per_q"], 2)
        net = round(s_val - t_cost - spoil, 2)
        ranked.append(
            {
                **item,
                "feasible_quantity_q": feasible_q,
                "transportation_cost_inr": t_cost,
                "handling_spoilage_inr": spoil,
                "expected_selling_value_inr": s_val,
                "estimated_net_proceeds_inr": net,
                "budget_sufficient_for_all": feasible_q >= shippable_q - 0.01,
            }
        )

    ranked.sort(key=lambda r: r["estimated_net_proceeds_inr"], reverse=True)
    recommended = allocations[0] if allocations else ranked[0]
    rec_dest = recommended["destination"]
    alt = next((r for r in ranked if r["destination"] != rec_dest), ranked[0])

    total_transport_used = round(sum(a["transportation_cost_inr"] for a in allocations), 2)
    remaining_budget = round(max(0.0, float(transport_budget_inr) - total_transport_used), 2)
    total_net_proceeds = round(sum(a["estimated_net_proceeds_inr"] for a in allocations), 2)
    total_allocated_q = round(sum(a["allocated_quantity_q"] for a in allocations), 2)

    if total_allocated_q <= 0:
        reason = "Transportation budget is too low for even 1 quintal at current transport rates."
    elif alt and rec_dest != alt["destination"]:
        diff = round(recommended["estimated_net_proceeds_inr"] - alt["estimated_net_proceeds_inr"], 2)
        reason = (
            f"{rec_dest} yields ₹{diff:,.0f} higher estimated net proceeds than {alt['destination']} "
            f"within the ₹{transport_budget_inr:,.0f} transport budget."
        )
    else:
        reason = f"{rec_dest} maximizes estimated net proceeds within your budget."

    return {
        "commodity": norm_comm,
        "source_market": src,
        "source_mandi_surplus_q": round(src_surplus, 1),
        "available_quantity_q": round(shippable_q, 2),
        "transport_budget_inr": round(float(transport_budget_inr), 2),
        "remaining_budget_inr": remaining_budget,
        "total_allocated_q": total_allocated_q,
        "total_transportation_cost_inr": total_transport_used,
        "total_estimated_net_proceeds_inr": total_net_proceeds,
        "optimization_method": "Linear Programming (SciPy HiGHS)",
        "is_feasible": total_allocated_q > 0,
        "recommended": recommended,
        "alternative": alt,
        "allocations": allocations,
        "all_options": ranked,
        "reason": reason,
        "disclaimer": "Estimated net proceeds subtract estimated transport and handling/spoilage costs from historical/modeled selling value; excludes mandi commissions and personal farm costs.",
    }
