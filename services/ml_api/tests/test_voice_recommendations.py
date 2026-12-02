"""Backend contract tests for confirmed voice-led recommendation requests."""

from __future__ import annotations

import os
import shutil
import tempfile
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[3]


class VoiceRecommendationContractTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.temp_dir = tempfile.TemporaryDirectory()
        cls.test_db = Path(cls.temp_dir.name) / "civix-test.db"
        shutil.copy2(ROOT / "data" / "civix.db", cls.test_db)
        os.environ["DATABASE_URL"] = f"sqlite:///{cls.test_db.as_posix()}"

        from fastapi.testclient import TestClient
        from services.ml_api.main import app

        cls.client_context = TestClient(app)
        cls.client = cls.client_context.__enter__()

    @classmethod
    def tearDownClass(cls) -> None:
        cls.client_context.__exit__(None, None, None)
        from services.core.database.connection import engine

        engine.dispose()
        cls.temp_dir.cleanup()

    def test_unconfirmed_flow_profile_is_rejected(self) -> None:
        response = self.client.post(
            "/v1/recommendations",
            json={
                "input_route": "wispr_flow",
                "input_route_declared_by_citizen": True,
                "profile_confirmed": False,
                "profile": {"age": 64, "state": "Uttar Pradesh", "isBPL": True},
            },
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("Confirm", response.json()["detail"])

    def test_confirmed_flow_profile_creates_session_and_returns_schemes(self) -> None:
        response = self.client.post(
            "/v1/recommendations",
            json={
                "input_route": "wispr_flow",
                "input_route_declared_by_citizen": True,
                "profile_confirmed": True,
                "profile": {
                    "age": 64,
                    "state": "Uttar Pradesh",
                    "isBPL": True,
                    "annualIncome": 100000,
                    "occupation": "retired",
                },
            },
        )
        self.assertEqual(response.status_code, 200, response.text)
        body = response.json()
        self.assertTrue(body["session_id"])
        self.assertGreater(len(body["ranked_schemes"]), 0)
        self.assertEqual(body["input_provenance"]["input_route"], "wispr_flow")
        self.assertTrue(body["input_provenance"]["declared_by_citizen"])
        self.assertTrue(body["input_provenance"]["profile_confirmed"])
        self.assertFalse(body["input_provenance"]["verified_by_civix"])


if __name__ == "__main__":
    unittest.main()
