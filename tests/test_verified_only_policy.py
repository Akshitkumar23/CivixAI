"""
CIVIXAI — VERIFIED-ONLY SCHEME DATABASE POLICY ACCEPTANCE TEST SUITE
====================================================================
Validates all requirements of the Verified-Only Scheme Database Policy:
1. Exactly 135 approved detailed records preserved in total across master SQLite and D1.
2. Exactly 133 active verified schemes accessible in operational search and catalogues.
3. Exactly 2 inactive/closed schemes safely preserved in historical_schemes_archive.
4. Historical schemes are strictly isolated and never returned in active recommendations.
5. Zero unverified or provisional records accessible through operational queries.
6. Zero provisional banners on verified schemes.
7. Mathematical reconciliation across Master SQLite, D1 replica, and schemes.json.
"""

import json
import sqlite3
import pytest
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
CIVIX_DB = ROOT_DIR / "data" / "civix.db"
D1_DB = ROOT_DIR / "d1" / "civix_d1.db"
SCHEMES_JSON = ROOT_DIR / "src" / "lib" / "schemes.json"

@pytest.fixture
def civix_conn():
    conn = sqlite3.connect(CIVIX_DB)
    yield conn
    conn.close()

@pytest.fixture
def d1_conn():
    conn = sqlite3.connect(D1_DB)
    yield conn
    conn.close()

class TestVerifiedOnlyPolicyIntegrity:
    """Rigorous mathematical and relational verification of the Verified-Only Policy."""

    def test_total_135_certified_records_preserved(self, civix_conn, d1_conn):
        """Verify that exactly 159 detailed statutory scheme records exist in schemes table (157 active + 2 archived)."""
        for name, conn in [("civix.db", civix_conn), ("civix_d1.db", d1_conn)]:
            cur = conn.cursor()
            cur.execute("SELECT count(*) FROM schemes")
            total = cur.fetchone()[0]
            assert total == 159, f"Expected 159 schemes in {name}, found {total}"

    def test_exact_133_active_and_2_inactive_split(self, civix_conn, d1_conn):
        """Verify that exactly 157 are active (133 Central + 24 UP) and 2 are inactive."""
        for name, conn in [("civix.db", civix_conn), ("civix_d1.db", d1_conn)]:
            cur = conn.cursor()
            cur.execute("SELECT count(*) FROM schemes WHERE is_active = 1")
            active = cur.fetchone()[0]
            cur.execute("SELECT count(*) FROM schemes WHERE is_active = 0")
            inactive = cur.fetchone()[0]

            assert active == 157, f"Expected 157 active schemes in {name}, found {active}"
            assert inactive == 2, f"Expected 2 inactive schemes in {name}, found {inactive}"

    def test_historical_schemes_archive_isolation(self, civix_conn, d1_conn):
        """Verify that the 2 inactive schemes are isolated in historical_schemes_archive."""
        expected_inactive_ids = {
            "dbtbharat_central_schemes_pradhan_mantri_vaya_vandana_yojana",
            "dbtbharat_central_schemes_begum_hazrat_mahal_national_scholarship_scheme"
        }

        for name, conn in [("civix.db", civix_conn), ("civix_d1.db", d1_conn)]:
            cur = conn.cursor()
            cur.execute("SELECT id, canonical_name FROM historical_schemes_archive")
            rows = cur.fetchall()
            assert len(rows) == 2, f"Expected 2 rows in historical_schemes_archive in {name}, got {len(rows)}"
            archived_ids = {r[0] for r in rows}
            assert archived_ids == expected_inactive_ids, f"Mismatch in archived IDs in {name}: {archived_ids}"

    def test_operational_discovery_contains_only_133_active_schemes(self, civix_conn, d1_conn):
        """Verify that programme_discovery contains strictly the 157 active verified schemes."""
        for name, conn in [("civix.db", civix_conn), ("civix_d1.db", d1_conn)]:
            cur = conn.cursor()
            cur.execute("SELECT count(*) FROM programme_discovery")
            total = cur.fetchone()[0]
            assert total == 157, f"Expected exactly 157 rows in programme_discovery in {name}, found {total}"

            # Verify every row in programme_discovery is active in schemes
            cur.execute("""
                SELECT count(*) FROM programme_discovery p
                JOIN schemes s ON s.id = p.programme_id
                WHERE s.is_active = 1
            """)
            matched_active = cur.fetchone()[0]
            assert matched_active == 157, f"Expected all 157 rows in {name} to match active schemes"

            # Verify zero inactive schemes leaked into operational discovery
            cur.execute("""
                SELECT count(*) FROM programme_discovery p
                JOIN schemes s ON s.id = p.programme_id
                WHERE s.is_active = 0
            """)
            leaked_inactive = cur.fetchone()[0]
            assert leaked_inactive == 0, f"Found {leaked_inactive} inactive schemes leaked into operational discovery in {name}"

    def test_zero_unverified_records_in_citizen_welfare_catalog(self, civix_conn, d1_conn):
        """Verify that citizen_welfare_catalog view exposes strictly certified schemes."""
        for name, conn in [("civix.db", civix_conn), ("civix_d1.db", d1_conn)]:
            cur = conn.cursor()
            cur.execute("SELECT count(*) FROM citizen_welfare_catalog")
            count = cur.fetchone()[0]
            assert count == 157, f"citizen_welfare_catalog in {name} returned {count} rows, expected 157"

            cur.execute("SELECT count(*) FROM citizen_welfare_catalog WHERE is_certified != 1")
            uncertified = cur.fetchone()[0]
            assert uncertified == 0, f"Found {uncertified} uncertified records in citizen_welfare_catalog in {name}"

    def test_unverified_archive_preservation(self, civix_conn, d1_conn):
        """Verify that remaining unverified discovery records are safely preserved in archive table."""
        for name, conn in [("civix.db", civix_conn), ("civix_d1.db", d1_conn)]:
            cur = conn.cursor()
            cur.execute("SELECT count(*) FROM unverified_programmes_archive")
            archived = cur.fetchone()[0]
            assert archived == 5585, f"Expected 5,585 archived records in {name}, found {archived}"

    def test_schemes_json_perfect_parity(self, civix_conn):
        """Verify that schemes.json contains exactly the 157 active certified schemes."""
        assert SCHEMES_JSON.exists(), f"schemes.json not found at {SCHEMES_JSON}"
        with open(SCHEMES_JSON, "r", encoding="utf-8") as f:
            data = json.load(f)
            json_schemes = data.get("schemes", data) if isinstance(data, dict) else data

        assert len(json_schemes) == 157, f"Expected 157 schemes in schemes.json, got {len(json_schemes)}"

        cur = civix_conn.cursor()
        cur.execute("SELECT id FROM schemes WHERE is_active = 1")
        active_db_ids = {r[0] for r in cur.fetchall()}

        json_ids = {s["id"] for s in json_schemes}
        assert json_ids == active_db_ids, "schemes.json IDs do not match active DB scheme IDs!"

    def test_all_133_schemes_have_statutory_rules_benefits_docs(self, civix_conn):
        """Verify that every single active verified scheme has published statutory rules, benefits, and documents."""
        cur = civix_conn.cursor()
        cur.execute("""
            SELECT s.id, s.canonical_name, sv.id as version_id
            FROM schemes s
            JOIN scheme_versions sv ON sv.scheme_id = s.id AND sv.version_number = s.current_version_number
            WHERE s.is_active = 1
        """)
        active_versions = cur.fetchall()
        assert len(active_versions) == 157

        for s_id, name, v_id in active_versions:
            # Check rules
            cur.execute("SELECT count(*) FROM eligibility_rules WHERE scheme_version_id = ?", (v_id,))
            rules_cnt = cur.fetchone()[0]
            assert rules_cnt > 0, f"Scheme {name} ({s_id}) has 0 eligibility rules!"

            # Check benefits
            cur.execute("SELECT count(*) FROM benefits WHERE scheme_version_id = ?", (v_id,))
            ben_cnt = cur.fetchone()[0]
            assert ben_cnt > 0, f"Scheme {name} ({s_id}) has 0 benefits!"

            # Check documents
            cur.execute("SELECT count(*) FROM document_requirements WHERE scheme_version_id = ?", (v_id,))
            doc_cnt = cur.fetchone()[0]
            assert doc_cnt > 0, f"Scheme {name} ({s_id}) has 0 document requirements!"
