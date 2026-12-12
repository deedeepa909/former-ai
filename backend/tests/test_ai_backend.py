from pathlib import Path
import sys
import unittest

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from ai.gemini_service import is_gemini_configured, stream_gemini_response
from ai.market_tools import (
    build_allowlist_actions,
    compareMarkets,
    getPriceForecast,
    getSupplyDemand,
    runWhatIfSimulation,
)
from ai.prompt_builder import build_grounded_prompt
from ai.rag_service import RagService


class AgriPulseBackendTests(unittest.TestCase):
    def test_supply_demand_matches_frontend(self) -> None:
        dvg = getSupplyDemand("Tomato", "Davanagere")
        self.assertEqual(dvg["available_supply_q"], 1300)
        self.assertEqual(dvg["net_requirement_q"], 1100)
        self.assertEqual(dvg["mismatch_q"], 200)
        self.assertEqual(dvg["mismatch_pct"], 18.18)
        self.assertEqual(dvg["status"], "Surplus")

        blr = getSupplyDemand("Tomato", "Bengaluru")
        self.assertEqual(blr["mismatch_q"], -140)
        self.assertEqual(blr["status"], "Shortage")

        mys = getSupplyDemand("Tomato", "Mysuru")
        self.assertEqual(mys["mismatch_q"], 0)
        self.assertEqual(mys["status"], "Balanced")

    def test_market_recommendation_math(self) -> None:
        rows = compareMarkets("Tomato", "Davanagere", 10.0, 4.0)
        self.assertEqual(rows[0]["destination"], "Bengaluru")
        self.assertEqual(rows[0]["gross_revenue_rs"], 27800)
        self.assertEqual(rows[0]["transport_cost_rs"], 1060)
        self.assertEqual(rows[0]["net_revenue_rs"], 26740)

    def test_what_if_simulation_presets(self) -> None:
        self.assertEqual(runWhatIfSimulation("Tomato", "Davanagere", 30, 0)["simulated"]["mismatch_q"], 560)
        self.assertEqual(runWhatIfSimulation("Tomato", "Davanagere", 0, 20)["simulated"]["mismatch_q"], 0)
        self.assertEqual(runWhatIfSimulation("Tomato", "Davanagere", 30, 20)["simulated"]["mismatch_q"], 360)
        self.assertEqual(runWhatIfSimulation("Tomato", "Davanagere", -50, 0)["simulated"]["mismatch_q"], -400)

    def test_forecast_horizons(self) -> None:
        self.assertEqual(len(getPriceForecast("Tomato", "Davanagere", 3)["forecast_days"]), 3)
        self.assertEqual(len(getPriceForecast("Tomato", "Davanagere", 5)["forecast_days"]), 5)
        self.assertEqual(len(getPriceForecast("Tomato", "Davanagere", 7)["forecast_days"]), 7)

    def test_rag_retrieval_and_metadata(self) -> None:
        rag = RagService(BACKEND_DIR / "knowledge")
        self.assertGreater(rag.store.count(), 0)
        hits = rag.retrieve("What is tomato price in Davanagere?", commodity="Tomato", market="Davanagere")
        self.assertGreater(len(hits), 0)
        self.assertIn("dataType", hits[0])

    def test_allowlist_navigation(self) -> None:
        actions = build_allowlist_actions("Open price forecasting and select Onion in Mysuru for 7 days")
        types = {a["type"] for a in actions}
        self.assertIn("navigate", types)
        self.assertIn("set_commodity", types)
        self.assertIn("set_market", types)
        self.assertIn("set_horizon", types)

    def test_missing_gemini_key_is_honest(self) -> None:
        self.assertFalse(is_gemini_configured())
        sys_inst, user_p, tools = build_grounded_prompt(
            "What is today's tomato price?",
            "en",
            [],
            {"commodity": "Tomato", "market": "Davanagere", "horizonDays": 7},
            [],
        )
        events = list(stream_gemini_response(sys_inst, user_p, tools))
        meta = next(e for e in events if e["type"] == "meta")
        self.assertFalse(meta["gemini_connected"])
        text = "".join(e.get("content", "") for e in events if e["type"] == "token")
        self.assertIn("Gemini API is not connected", text)


if __name__ == "__main__":
    unittest.main()
