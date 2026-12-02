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

    def test_seeded_database_ranks_farmer_and_student_profiles_differently(self) -> None:
        """Completed profiles must reach the real evaluator, not a shared canned list."""
        request_metadata = {
            "input_route": "wispr_flow",
            "input_route_declared_by_citizen": True,
            "profile_confirmed": True,
        }
        farmer_response = self.client.post(
            "/v1/recommendations",
            json={
                **request_metadata,
                "profile": {
                    "age": 42,
                    "annualIncome": 120000,
                    "state": "Uttar Pradesh",
                    "district": "Bijnor",
                    "occupation": "farmer",
                    "landAcres": 2,
                    "landOwnership": "self-owned",
                    "crop": "sugarcane",
                    "hasPmKisan": True,
                },
            },
        )
        student_response = self.client.post(
            "/v1/recommendations",
            json={
                **request_metadata,
                "profile": {
                    "age": 20,
                    "annualIncome": 150000,
                    "state": "Uttar Pradesh",
                    "district": "Lucknow",
                    "occupation": "student",
                    "educationLevel": "BTech",
                },
            },
        )

        self.assertEqual(farmer_response.status_code, 200, farmer_response.text)
        self.assertEqual(student_response.status_code, 200, student_response.text)
        farmer_schemes = farmer_response.json()["ranked_schemes"]
        student_schemes = student_response.json()["ranked_schemes"]
        self.assertTrue(farmer_schemes)
        self.assertTrue(student_schemes)

        farmer_ids = [scheme["scheme_id"] for scheme in farmer_schemes]
        student_ids = [scheme["scheme_id"] for scheme in student_schemes]
        self.assertEqual(farmer_ids[0], "dbtbharat_central_schemes_pm_kisan")
        self.assertEqual(
            student_ids[0],
            "dbtbharat_central_schemes_saksham_scholarship_for_differently_abled_students_of_degree",
        )
        self.assertNotEqual(farmer_ids[0], student_ids[0])
        self.assertTrue(set(farmer_ids) - set(student_ids))
        self.assertTrue(set(student_ids) - set(farmer_ids))


if __name__ == "__main__":
    unittest.main()
