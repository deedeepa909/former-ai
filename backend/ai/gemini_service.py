"""Google Gemini streaming service using official google-genai SDK."""

import os
from typing import Any, Iterator


def get_gemini_config() -> tuple[str, str]:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip() or "gemini-2.5-flash"
    return api_key, model


def is_gemini_configured() -> bool:
    api_key, _ = get_gemini_config()
    return bool(api_key)


def stream_gemini_response(
    system_instruction: str,
    user_prompt: str,
    tool_results: dict[str, Any],
) -> Iterator[dict[str, Any]]:
    api_key, model = get_gemini_config()

    if not api_key:
        yield {
            "type": "meta",
            "gemini_connected": False,
            "data_badge": "Gemini Not Connected · Deterministic Tools + RAG",
        }
        cp = tool_results["current_price"]
        sd = tool_results["supply_demand"]
        fc = tool_results["forecast"]
        recs = tool_results["market_comparison_10q_rs4"]

        cp_line = (
            f"- **{cp['commodity']} ({cp['market']}) Modal Price ({cp['last_sample_date']}):** ₹{cp['modal_price_rs_per_q']:,.2f} / quintal *({cp['data_type']})*"
            if cp.get("available")
            else f"- **{cp['commodity']} ({cp['market']}) Modal Price:** Data unavailable"
        )
        fc_line = (
            f"- **{fc['horizon_days']}-Day {fc.get('model', 'ML')} Forecast ({fc['forecast_days'][-1]['date']}):** ₹{fc['forecast_days'][-1]['predicted_price_rs_per_q']:,.2f} / quintal"
            if fc.get("available") and fc.get("forecast_days")
            else f"- **{fc['horizon_days']}-Day Forecast:** Data unavailable"
        )
        sd_line = (
            f"- **Supply-Demand Status:** {sd['status']} ({sd['mismatch_q']:+g} q, {sd['mismatch_pct']:+.2f}%)"
            if sd.get("available")
            else "- **Supply-Demand Status:** Data unavailable"
        )
        best_line = (
            f"- **Top Net Market (10 q @ ₹4/t-km):** {recs[0]['destination']} (₹{recs[0]['net_revenue_rs']:,.0f} net)"
            if recs
            else "- **Top Net Market:** Data unavailable"
        )

        msg = (
            "**Gemini API is not connected** (`GEMINI_API_KEY` is not set in `backend/.env`).\n\n"
            "I cannot generate a Gemini AI narrative without credentials, so here are the "
            "**verified deterministic calculations & RAG context** for your current view:\n\n"
            f"{cp_line}\n"
            f"{fc_line}\n"
            f"{sd_line}\n"
            f"{best_line}\n\n"
            "Add your `GEMINI_API_KEY` to `backend/.env` and restart the FastAPI server to enable Gemini streaming."
        )
        yield {"type": "token", "content": msg}
        yield {"type": "done"}
        return

    try:
        from google import genai  # type: ignore
        from google.genai import types  # type: ignore

        client = genai.Client(api_key=api_key)
        yield {
            "type": "meta",
            "gemini_connected": True,
            "data_badge": f"Gemini ({model}) + RAG · Illustrative Demo Data",
        }

        response_stream = client.models.generate_content_stream(
            model=model,
            contents=user_prompt,
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                temperature=0.3,
                max_output_tokens=700,
            ),
        )

        for chunk in response_stream:
            text = getattr(chunk, "text", None)
            if text:
                yield {"type": "token", "content": text}

        yield {"type": "done"}
    except Exception as exc:
        err_text = str(exc)
        friendly = (
            "Gemini API quota limit reached. Please wait a moment and retry."
            if "429" in err_text or "quota" in err_text.lower()
            else f"Gemini request failed: {err_text}"
        )
        yield {
            "type": "meta",
            "gemini_connected": False,
            "data_badge": "Gemini Error",
        }
        yield {"type": "token", "content": f"**{friendly}**"}
        yield {"type": "done"}
