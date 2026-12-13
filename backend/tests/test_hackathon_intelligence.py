import sys
from pathlib import Path
import unittest

from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from main import app  # noqa: E402
from services.market_cache import MarketCache  # noqa: E402


class HackathonIntelligenceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.client = TestClient(app)

    def test_weather_impact_reproducible_and_labeled(self) -> None:
        r1 = self.client.get("/api/weather/impact?commodity=Tomato&market=Davangere&scenario=heavy_rain")
        r2 = self.client.get("/api/weather/impact?commodity=Tomato&market=Davangere&scenario=heavy_rain")
        self.assertEqual(r1.status_code, 200)
        d1, d2 = r1.json(), r2.json()
        self.assertTrue(d1["is_synthetic_weather"])
        self.assertEqual(d1["label"], "Simulated Weather Scenario")
        self.assertEqual(d1["price_direction"], "upward")
        self.assertEqual(d1, d2)

    def test_multimodel_forecast_and_metrics(self) -> None:
        r = self.client.get("/api/forecast/multimodel?commodity=Tomato&market=Davangere&horizon=7")
        self.assertEqual(r.status_code, 200)
        d = r.json()
        self.assertEqual(len(d["forecast"]), 7)
        self.assertEqual(d["latest_observed_date"], "2024-12-31")
        models = {m["model"] for m in d["model_comparison"]}
        self.assertEqual(models, {"Moving Average", "ARIMA", "XGBoost"})
        for m in d["model_comparison"]:
            self.assertGreater(m["test_mae"], 0)
            self.assertGreaterEqual(m["test_rmse"], m["test_mae"])

    def test_redistribution_optimizer_budget_and_quantity_constraints(self) -> None:
        r = self.client.post(
            "/api/redistribution/optimize",
            json={
                "commodity": "Tomato",
                "source_market": "Davangere",
                "available_quantity_q": 20,
                "transport_budget_inr": 3000,
            },
        )
        self.assertEqual(r.status_code, 200)
        d = r.json()
        self.assertTrue(d["is_feasible"])
        self.assertLessEqual(d["total_allocated_q"], 20.0)
        self.assertLessEqual(d["total_transportation_cost_inr"], 3000.0)
        self.assertGreater(d["total_estimated_net_proceeds_inr"], 0)

        # Tight budget test (₹0 budget -> only local if cost > 0, or 0 allocated)
        r_zero = self.client.post(
            "/api/redistribution/optimize",
            json={
                "commodity": "Tomato",
                "source_market": "Davangere",
                "available_quantity_q": 20,
                "transport_budget_inr": 0,
            },
        )
        self.assertEqual(r_zero.status_code, 200)
        self.assertEqual(r_zero.json()["total_transportation_cost_inr"], 0.0)

    def test_market_cache_never_overwrites_with_empty_list(self) -> None:
        mc = MarketCache(fresh_ttl_sec=900.0, stale_ttl_sec=86400.0)
        mc.get_or_fetch("k", lambda: ("2026-12-12T10:00:00", [{"modal_price": 2400}]))
        payload, _, _ = mc.get_or_fetch("k", lambda: ("2026-12-13T07:00:00", []), force_refresh=True)
        self.assertEqual(payload, [])
        # Original non-empty entry must remain intact in cache
        cached_payload, _, _ = mc.get_or_fetch("k", lambda: ("2026-12-13T07:05:00", [{"modal_price": 2500}]))
        self.assertEqual(cached_payload, [{"modal_price": 2400}])

    def test_chatbot_multilingual_and_intelligence_queries(self) -> None:
        for msg, expected_lang in [
            ("How will heavy rainfall affect tomato supply?", "en"),
            ("Where can I transport 20 quintals within ₹3,000?", "en"),
            ("What is the predicted price for the next seven days?", "en"),
            ("ನಾನು ನನ್ನ ಟೊಮೆಟೊವನ್ನು ಯಾವ ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ಮಾರಾಟ ಮಾಡಬೇಕು?", "kn"),
            ("आज प्याज की कीमत क्या है?", "hi"),
        ]:
            r = self.client.post(
                "/api/ai/chat/stream",
                json={
                    "message": msg,
                    "language": expected_lang,
                    "history": [],
                    "dashboard_context": {"commodity": "Tomato", "market": "Davangere"},
                },
            )
            self.assertEqual(r.status_code, 200)
            body = r.text
            self.assertIn('"type": "token"', body)
            import json
            tokens = [
                json.loads(line[6:])["content"]
                for line in body.splitlines()
                if line.startswith("data: ") and '"type": "token"' in line
            ]
            decoded = "".join(tokens)
            if expected_lang == "kn":
                self.assertRegex(decoded, r"[\u0c80-\u0cff]")
            elif expected_lang == "hi":
                self.assertRegex(decoded, r"[\u0900-\u097f]")
