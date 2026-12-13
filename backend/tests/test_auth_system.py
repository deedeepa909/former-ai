import sys
import tempfile
from pathlib import Path
import unittest

from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from main import app  # noqa: E402
import services.auth_service as auth_service  # noqa: E402
import services.dataset_service as dataset_service  # noqa: E402
import services.scenario_persistence_service as scenario_service  # noqa: E402


class AuthSystemTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls._tmp = tempfile.TemporaryDirectory()
        cls._orig_auth = auth_service.AUTH_DB_PATH
        cls._orig_ds = dataset_service.DB_PATH
        cls._orig_scn = scenario_service.DB_PATH
        auth_service.AUTH_DB_PATH = Path(cls._tmp.name) / "auth.db"
        dataset_service.DB_PATH = Path(cls._tmp.name) / "datasets.db"
        scenario_service.DB_PATH = Path(cls._tmp.name) / "scenarios.db"
        auth_service._FAILED_LOGINS.clear()

    @classmethod
    def tearDownClass(cls) -> None:
        auth_service.AUTH_DB_PATH = cls._orig_auth
        dataset_service.DB_PATH = cls._orig_ds
        scenario_service.DB_PATH = cls._orig_scn
        cls._tmp.cleanup()

    def test_register_duplicate_login_reset_logout_and_isolation(self) -> None:
        client_a = TestClient(app)
        client_b = TestClient(app)

        # 0. Unauthorized access blocked
        self.assertEqual(client_a.get("/api/auth/profile").status_code, 401)
        self.assertEqual(
            client_a.post("/api/datasets/import", json={"csv_text": "a,b\n1,2", "file_name": "x.csv"}).status_code,
            401,
        )
        self.assertEqual(client_a.get("/api/scenarios").status_code, 401)

        # 1. Register User A -> returns one-time recovery code
        r_reg = client_a.post(
            "/api/auth/register",
            json={
                "full_name": "Ramesh Gowda",
                "username": "ramesh_gowda",
                "password": "PassWord123",
            },
        )
        self.assertEqual(r_reg.status_code, 200)
        self.assertTrue(r_reg.json()["authenticated"])
        self.assertEqual(r_reg.json()["user"]["full_name"], "Ramesh Gowda")
        self.assertEqual(r_reg.json()["user"]["username"], "ramesh_gowda")
        recovery_code = r_reg.json().get("recovery_code")
        self.assertTrue(recovery_code and recovery_code.startswith("AGP-"))

        # 2. Duplicate username rejected with 409
        r_dup = client_b.post(
            "/api/auth/register",
            json={
                "full_name": "Another User",
                "username": "ramesh_gowda",
                "password": "PassWord123",
            },
        )
        self.assertEqual(r_dup.status_code, 409)

        # 3. Session persistence & profile update for User A
        r_sess = client_a.get("/api/auth/session")
        self.assertTrue(r_sess.json()["authenticated"])
        r_prof = client_a.put("/api/auth/profile", json={"preferred_language": "kn"})
        self.assertEqual(r_prof.status_code, 200)
        self.assertEqual(r_prof.json()["user"]["preferences"]["preferred_language"], "kn")

        # 4. User A imports dataset & saves scenario
        csv_sample = "Date,Commodity,Market,Modal_Price,Arrivals\n2025-01-01,Tomato,Davangere,2400,1200\n"
        r_imp = client_a.post("/api/datasets/import", json={"csv_text": csv_sample, "file_name": "ramesh.csv"})
        self.assertEqual(r_imp.status_code, 200)
        ds_id = r_imp.json()["dataset_id"]

        r_scn = client_a.post(
            "/api/scenarios/save",
            json={
                "name": "Ramesh Scenario",
                "dataset_id": "bundled",
                "commodity": "Tomato",
                "market": "Davangere",
                "forecast_model": "SeasonalMA",
                "forecast_date": "2024-12-31",
                "arrival_change_pct": 30,
                "demand_change_pct": 0,
            },
        )
        self.assertEqual(r_scn.status_code, 200)
        scn_id = r_scn.json()["scenario_id"]

        # 5. Register User B and verify complete data isolation
        r_reg_b = client_b.post(
            "/api/auth/register",
            json={
                "full_name": "Suresh Trader",
                "username": "suresh_trader",
                "password": "TraderPass99",
            },
        )
        self.assertEqual(r_reg_b.status_code, 200)
        self.assertEqual(client_b.get("/api/datasets").json()["imported"], [])
        self.assertEqual(client_b.get(f"/api/datasets/{ds_id}/records").status_code, 404)
        self.assertEqual(client_b.delete(f"/api/datasets/{ds_id}").status_code, 404)
        self.assertEqual(client_b.get("/api/scenarios").json()["scenarios"], [])
        self.assertEqual(client_b.delete(f"/api/scenarios/{scn_id}").status_code, 404)

        # 6. Logout User A & test wrong password + password reset with registration recovery code + login
        self.assertEqual(client_a.post("/api/auth/logout").status_code, 200)
        self.assertFalse(client_a.get("/api/auth/session").json()["authenticated"])

        r_bad = client_a.post(
            "/api/auth/login",
            json={"username": "ramesh_gowda", "password": "WrongPassword"},
        )
        self.assertEqual(r_bad.status_code, 401)

        r_conf = client_a.post(
            "/api/auth/reset-password",
            json={"username": "ramesh_gowda", "recovery_code": recovery_code, "new_password": "NewPass456"},
        )
        self.assertEqual(r_conf.status_code, 200)
        self.assertTrue(r_conf.json().get("new_recovery_code"))

        r_login_ok = client_a.post(
            "/api/auth/login",
            json={"username": "ramesh_gowda", "password": "NewPass456", "remember_me": True},
        )
        self.assertEqual(r_login_ok.status_code, 200)
        self.assertTrue(r_login_ok.json()["authenticated"])
