"""Language-aware deterministic backend answers for weather, forecasts, redistribution, and multilingual price queries."""

from __future__ import annotations

import re
from typing import Any

from services.live_market_service import LiveFeedError, get_live_mandi_board
from services.multimodel_forecast_service import run_multimodel_forecast
from services.redistribution_optimizer import optimize_redistribution
from services.weather_service import analyze_weather_impact


def _detect_lang(message: str, selected_lang: str) -> str:
    if re.search(r"[\u0c80-\u0cff]", message):
        return "kn"
    if re.search(r"[\u0900-\u097f]", message):
        return "hi"
    if selected_lang in ("kn", "hi", "en"):
        return selected_lang
    return "en"


def _detect_crop(message: str, default_crop: str) -> str:
    low = message.lower()
    if any(w in low for w in ("onion", "pyaz", "pyaaz", "ಈರುಳ್ಳಿ", "प्याज")):
        return "Onion"
    if any(w in low for w in ("tomato", "tamatar", "ಟೊಮೇಟೊ", "ಟೊಮೆಟೊ", "टमाटर")):
        return "Tomato"
    return default_crop if default_crop in ("Tomato", "Onion") else "Tomato"


def _detect_market(message: str, default_market: str) -> str:
    low = message.lower()
    if any(w in low for w in ("chikka", "chikmag", "ಚಿಕ್ಕಮಗಳೂರು", "चिक्कमगलूरु")):
        return "Chikkamagalore"
    if any(w in low for w in ("mysur", "mysore", "bandipalya", "ಮೈಸೂರು", "मैसूर")):
        return "Mysore (Bandipalya)"
    if any(w in low for w in ("davang", "davanag", "ದಾವಣಗೆರೆ", "दावणगेरे")):
        return "Davangere"
    return default_market


def intelligence_answer(
    message: str,
    language: str,
    dashboard_context: dict[str, Any],
) -> tuple[str, str] | None:
    lang = _detect_lang(message, language)
    crop = _detect_crop(message, str(dashboard_context.get("commodity", "Tomato")))
    market = _detect_market(message, str(dashboard_context.get("market", "Davangere")))
    low = message.lower()

    # 1. Weather scenario questions
    if any(w in low for w in ("rainfall", "heavy rain", "weather", "monsoon", "ಮಳೆ", "ಹವಾಮಾನ", "बारिश", "मौसम")):
        sc = "dry_spell" if any(w in low for w in ("dry", "drought", "ಒಣ", "सूखा")) else "heavy_rain"
        w = analyze_weather_impact(commodity=crop, market=market, scenario=sc)
        if lang == "kn":
            return (
                "Simulated Weather Scenario",
                f"**ಕೃತಕ ಹವಾಮಾನ ವಿಶ್ಲೇಷಣೆ ({w['commodity']} · {w['market']})**\n\n"
                f"- ಸನ್ನಿವೇಶ: **{w['scenario_label']}** ({w['weather_indicators']['rainfall_mm']} mm)\n"
                f"- ಪೂರೈಕೆ ಪರಿಣಾಮ: **{w['supply_impact_pct']:+g}%** ({w['baseline_arrivals_q']} q → {w['projected_arrivals_q']} q)\n"
                f"- ನಿರೀಕ್ಷಿತ ಬೆಲೆ ಒತ್ತಡ: **{w['expected_price_delta_pct']:+.2f}%** (₹{w['baseline_price_inr_per_q']:,.0f}/q → ₹{w['projected_price_inr_per_q']:,.0f}/q)\n\n"
                f"*{w['disclaimer']}*",
            )
        if lang == "hi":
            return (
                "Simulated Weather Scenario",
                f"**सिम्युलेटेड मौसम विश्लेषण ({w['commodity']} · {w['market']})**\n\n"
                f"- परिदृश्य: **{w['scenario_label']}** ({w['weather_indicators']['rainfall_mm']} mm)\n"
                f"- आपूर्ति प्रभाव: **{w['supply_impact_pct']:+g}%** ({w['baseline_arrivals_q']} q → {w['projected_arrivals_q']} q)\n"
                f"- मूल्य दबाव: **{w['expected_price_delta_pct']:+.2f}%** (₹{w['baseline_price_inr_per_q']:,.0f}/q → ₹{w['projected_price_inr_per_q']:,.0f}/q)\n\n"
                f"*{w['disclaimer']}*",
            )
        return (
            "Simulated Weather Scenario",
            f"**Simulated Weather Scenario ({w['commodity']} · {w['market']})**\n\n"
            f"- {w['explanation']}\n"
            f"- Arrivals: **{w['baseline_arrivals_q']} q → {w['projected_arrivals_q']} q** ({w['supply_impact_pct']:+g}%)\n"
            f"- Estimated Price Shift: **₹{w['baseline_price_inr_per_q']:,.0f}/q → ₹{w['projected_price_inr_per_q']:,.0f}/q** ({w['expected_price_delta_pct']:+.2f}%)\n\n"
            f"*{w['disclaimer']}*",
        )

    # 2. Budget-constrained redistribution / best market to sell
    if any(w in low for w in ("transport", "budget", "within", "quintal", "where should i sell", "which market", "ಮಾರಾಟ", "ಬಜೆಟ್", "बेचना", "मंडी में", "परिवहन")):
        qty_m = re.search(r"(\d+(?:\.\d+)?)\s*(?:quintals?|qtl|q\b|ಕ್ವಿಂಟಾಲ್|क्विंटल)", low)
        bud_m = re.search(r"(?:₹|rs\.?|inr|within|budget)\s*([\d,]+)", low)
        qty = float(qty_m.group(1)) if qty_m else 20.0
        budget = float(bud_m.group(1).replace(",", "")) if bud_m else 3000.0
        opt = optimize_redistribution(
            commodity=crop,
            source_market=market,
            available_quantity_q=qty,
            transport_budget_inr=budget,
        )
        rec = opt["recommended"]
        if lang == "kn":
            return (
                "LP Redistribution Optimizer",
                f"**ಉತ್ತಮ ಮಾರುಕಟ್ಟೆ ಶಿಫಾರಸು ({opt['commodity']} · {opt['source_market']} → {rec['destination']})**\n\n"
                f"- ಶಿಫಾರಸು ಪ್ರಮಾಣ: **{opt['total_allocated_q']} q** (ಬಜೆಟ್: ₹{opt['transport_budget_inr']:,.0f})\n"
                f"- ಸಾಗಣೆ ವೆಚ್ಚ: **₹{opt['total_transportation_cost_inr']:,.0f}** (ಉಳಿದ ಬಜೆಟ್: ₹{opt['remaining_budget_inr']:,.0f})\n"
                f"- ಅಂದಾಜು ನಿವ್ವಳ ಆದಾಯ: **₹{opt['total_estimated_net_proceeds_inr']:,.0f}**\n"
                f"- {opt['reason']}",
            )
        if lang == "hi":
            return (
                "LP Redistribution Optimizer",
                f"**सर्वोत्तम मंडी सिफारिश ({opt['commodity']} · {opt['source_market']} → {rec['destination']})**\n\n"
                f"- सुझाई गई मात्रा: **{opt['total_allocated_q']} q** (बजट: ₹{opt['transport_budget_inr']:,.0f})\n"
                f"- परिवहन खर्च: **₹{opt['total_transportation_cost_inr']:,.0f}** (शेष बजट: ₹{opt['remaining_budget_inr']:,.0f})\n"
                f"- अनुमानित शुद्ध आय: **₹{opt['total_estimated_net_proceeds_inr']:,.0f}**\n"
                f"- {opt['reason']}",
            )
        return (
            "LP Redistribution Optimizer",
            f"**Smart Redistribution ({opt['commodity']} · {opt['source_market']} → {rec['destination']})**\n\n"
            f"- Suggested Quantity: **{opt['total_allocated_q']} q** within ₹{opt['transport_budget_inr']:,.0f} budget\n"
            f"- Transportation Cost: **₹{opt['total_transportation_cost_inr']:,.0f}** (Remaining: ₹{opt['remaining_budget_inr']:,.0f})\n"
            f"- Estimated Net Proceeds: **₹{opt['total_estimated_net_proceeds_inr']:,.0f}**\n"
            f"- {opt['reason']}",
        )

    # 3. 7-day Multi-Model Price Forecast
    if any(w in low for w in ("predicted price", "next seven days", "next 7 days", "7-day forecast", "7 day forecast", "ಮುನ್ಸೂಚನೆ", "पूर्वानुमान")):
        fc = run_multimodel_forecast(commodity=crop, market=market, horizon=7)
        if lang == "kn":
            return (
                f"Multi-Model ({fc['selected_model']})",
                f"**7-ದಿನಗಳ ಬೆಲೆ ಮುನ್ಸೂಚನೆ ({fc['commodity']} · {fc['market']})**\n\n"
                f"- ಆಯ್ಕೆಯಾದ ಮಾದರಿ: **{fc['selected_model']}**\n"
                f"- ಇತ್ತೀಚಿನ ದಾಖಲಿತ ಬೆಲೆ ({fc['latest_observed_date']}): **₹{fc['latest_observed_price']:,.2f}/q**\n"
                f"- ನಿರೀಕ್ಷಿತ 7-ದಿನದ ಬೆಲೆ: **₹{fc['expected_price']:,.2f}/q** (80% ವ್ಯಾಪ್ತಿ: ₹{fc['price_range']['min']:,.0f} – ₹{fc['price_range']['max']:,.0f})\n"
                f"- *{fc['historical_model_notice']}*",
            )
        if lang == "hi":
            return (
                f"Multi-Model ({fc['selected_model']})",
                f"**7-दिन मूल्य पूर्वानुमान ({fc['commodity']} · {fc['market']})**\n\n"
                f"- चयनित मॉडल: **{fc['selected_model']}**\n"
                f"- अंतिम दर्ज भाव ({fc['latest_observed_date']}): **₹{fc['latest_observed_price']:,.2f}/q**\n"
                f"- अपेक्षित 7-दिन भाव: **₹{fc['expected_price']:,.2f}/q** (80% सीमा: ₹{fc['price_range']['min']:,.0f} – ₹{fc['price_range']['max']:,.0f})\n"
                f"- *{fc['historical_model_notice']}*",
            )
        return (
            f"Multi-Model ({fc['selected_model']})",
            f"**7-Day Price Prediction ({fc['commodity']} · {fc['market']})**\n\n"
            f"- Selected Model: **{fc['selected_model']}**\n"
            f"- Latest Observed ({fc['latest_observed_date']}): **₹{fc['latest_observed_price']:,.2f}/q**\n"
            f"- Expected 7-Day Price: **₹{fc['expected_price']:,.2f}/q** (80% Interval: ₹{fc['price_range']['min']:,.0f} – ₹{fc['price_range']['max']:,.0f})\n"
            f"- *{fc['historical_model_notice']}*",
        )

    # 4. Kannada / Hindi direct price queries (including non-ASCII queries skipped by mandi_answer)
    if lang in ("kn", "hi") and any(w in low for w in ("ಬೆಲೆ", "ದರ", "ಮಂಡಿ", "भाव", "कीमत", "मंडी", "price", "rate")):
        try:
            board = get_live_mandi_board(state="Karnataka", commodity=crop, limit=10, allow_network=False)
            recs = board.get("records", [])
            if recs:
                r0 = recs[0]
                src_note = f"{board['source']} ({board['latest_report_date']})"
                if lang == "kn":
                    return (
                        src_note,
                        f"**{crop} ಮಂಡಿ ಬೆಲೆ ({r0['market']}, {board['latest_report_date']})**\n\n"
                        f"- ಮಾದರಿ ಬೆಲೆ (Modal): **₹{r0['modal_price']:,.0f}/ಕ್ವಿಂಟಾಲ್**\n"
                        f"- ಮೂಲ: {board['source']} (ಒಟ್ಟು {board['total_records']} ದಾಖಲೆಗಳು)",
                    )
                return (
                    src_note,
                    f"**{crop} मंडी भाव ({r0['market']}, {board['latest_report_date']})**\n\n"
                    f"- मोडल भाव: **₹{r0['modal_price']:,.0f}/क्विंटल**\n"
                    f"- स्रोत: {board['source']} (कुल {board['total_records']} रिकॉर्ड)",
                )
        except LiveFeedError:
            pass

    return None
