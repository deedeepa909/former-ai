import tempfile
import unittest
from datetime import date, timedelta
from pathlib import Path

from fastapi.testclient import TestClient
from main import app
import services.auth_service as auth_service


class ImportedForecastTests(unittest.TestCase):
    def setUp(self):
        self._tmp_auth = tempfile.TemporaryDirectory()
        self._orig_auth_db = auth_service.AUTH_DB_PATH
        auth_service.AUTH_DB_PATH = Path(self._tmp_auth.name) / "test_auth.db"
        self.client = TestClient(app)
        self.client.post(
            "/api/auth/register",
            json={
                "full_name": "Imported Test Farmer",
                "username": "imported_test_farmer",
                "password": "TestPass123",
            },
        )
        self.addCleanup(self._cleanup_auth)
        self.addCleanup(self.client.close)

    def _cleanup_auth(self):
        auth_service.AUTH_DB_PATH = self._orig_auth_db
        self._tmp_auth.cleanup()

    def upload(self, prices):
        rows = ["date,commodity,market,modal_price"]
        for i, price in enumerate(prices):
            day = date(2025, 1, 1) + timedelta(days=i)
            rows.append(f"{day},Tomato,Davangere,{price}")
        result = self.client.post("/api/datasets/import", json={
            "file_name": "prices.csv", "csv_text": "\n".join(rows)
        }).json()
        self.addCleanup(self.client.delete, "/api/datasets/" + result["dataset_id"])
        return result

    def test_forward_fill_does_not_chain(self):
        data = self.upload(["", 100, "", "", "", "", 200])
        self.assertEqual(data["accepted_rows"], 5)
        self.assertEqual(data["imputed_prices"], 3)
        self.assertEqual(data["rejected_rows"], 2)

    def test_models_and_horizons(self):
        prices = [1500 + (i*17) % 121 for i in range(50)]
        dataset = self.upload(prices)["dataset_id"]
        for model in ("MA7", "Naive", "SeasonalMA", "ARIMA", "RandomForest"):
            for days in (3, 5, 7, 10, 14):
                with self.subTest(model=model, days=days):
                    params = dict(commodity="Tomato", market="Davangere", days=days, model=model)
                    res = self.client.get("/api/forecast", params=dict(params, dataset_id=dataset))
                    self.assertEqual(res.status_code, 200, res.text)
                    fc = res.json()
                    self.assertEqual(fc["dataset_id"], dataset)
                    self.assertEqual(fc["model"], model)
                    self.assertEqual(len(fc["predicted_prices"]), days)
                    self.assertEqual(fc["evaluation"]["N"], 14)
                    if days == 14:
                        other = self.client.post(f"/api/datasets/{dataset}/forecast", params=params)
                        self.assertEqual(other.json(), fc)
                    ma = round(sum(prices[-7:])/7, 2)
                    if model == "MA7":
                        self.assertEqual(fc["predicted_prices"], [ma]*days)
                    else:
                        self.assertNotEqual(fc["predicted_prices"], [ma]*days)
