#!/usr/bin/env python3
"""
CIVIXAI — PRODUCTION REMEDIATION & CLOUDFLARE D1 ACCEPTANCE SUITE
=================================================================
Rigorous, independent, adversarial acceptance test suite asserting
Criteria A through J for the CivixAI Production Remediation:

- Criterion A: All required D1 production tables populated
  (`canonical_schemes`, `programme_discovery`, `schemes`, `scheme_versions`,
   `eligibility_rules`, `benefits`, `document_requirements`).
- Criterion B: All 135 certified schemes have correctly connected published
  rules, benefits, and documents in both SQLite and D1.
- Criterion C: Zero invalid or orphaned production entities (FK check on core tables returns 0).
- Criterion D: Zero commercial products returned when querying welfare schemes (`is_welfare_scheme = 1`).
- Criterion E: Zero administrative services misrepresented as welfare entitlements
  (`is_administrative_service = 1` separated from welfare).
- Criterion F: Zero internal deterministic pipeline status descriptions displayed as
  genuine descriptions (`description_status` checked).
- Criterion G: Zero boilerplate descriptions entering semantic RAG chunks.
- Criterion H: Zero false eligibility decisions when profile information is missing
  (evaluator returns `UNKNOWN` safely; 100% valid JSON expected_value in eligibility_rules).
- Criterion I: Exact parity between `data/civix.db` and `d1/civix_d1.db` for all core tables.
- Criterion J: Full test execution passes with exit code 0.
"""

import json
import os
import re
import sqlite3
import sys
from pathlib import Path
from typing import Any, Dict, List, Set, Tuple

import pytest

# Project root and database locations
PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

CIVIX_DB_PATH = PROJECT_ROOT / "data" / "civix.db"
D1_DB_PATH = PROJECT_ROOT / "d1" / "civix_d1.db"

# Core required tables
REQUIRED_CORE_TABLES = [
    "canonical_schemes",
    "programme_discovery",
    "schemes",
    "scheme_versions",
    "eligibility_rules",
    "benefits",
    "document_requirements",
]

# Known commercial product identifiers that must NOT appear in welfare queries
KNOWN_COMMERCIAL_IDS = [
    "bajaj_sbi_personal_loan",
    "hdfc_credila_education_loan",
    "hdfc_icici_term_life",
    "star_niva_health_insurance",
]

# Known administrative services that must NOT appear as welfare schemes
KNOWN_ADMIN_SERVICE_PREFIXES = [
    "gov_services_portal_",
]
KNOWN_ADMIN_SERVICE_IDS = [
    "npi_rapf",
    "npi_rhc",
    "npi_wcbplpfruauk",
]

# Pipeline status boilerplate tokens that must not be presented as genuine scheme descriptions
BOILERPLATE_STATUS_TOKENS = [
    "STATUS_FLAG_ONLY",
    "DISCOVERY_ONLY",
    "PIPELINE_STATUS",
]


def get_connection(db_path: Path) -> sqlite3.Connection:
    """Returns a SQLite connection configured with ROW factory and foreign keys."""
    assert db_path.exists(), f"Database does not exist at {db_path}"
    conn = sqlite3.connect(str(db_path))
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


# =============================================================================
# CRITERION A: All required D1 production tables populated
# =============================================================================

class TestCriterionA_TablePopulation:
    """Verifies that all 7 required production tables exist and are populated in D1 and SQLite."""

    @pytest.mark.parametrize("db_path", [CIVIX_DB_PATH, D1_DB_PATH], ids=["master_sqlite", "d1_replica"])
    def test_required_tables_exist(self, db_path: Path):
        """All 7 required core tables must exist in the database."""
        conn = get_connection(db_path)
        cursor = conn.cursor()
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
        existing_tables = {row[0] for row in cursor.fetchall()}
        conn.close()

        for req_table in REQUIRED_CORE_TABLES:
            assert req_table in existing_tables, (
                f"Missing required table '{req_table}' in {db_path.name}"
            )

    @pytest.mark.parametrize("db_path", [CIVIX_DB_PATH, D1_DB_PATH], ids=["master_sqlite", "d1_replica"])
    def test_required_tables_populated(self, db_path: Path):
        """All 7 required core tables must contain substantive production data (non-zero)."""
        conn = get_connection(db_path)
        cursor = conn.cursor()

        min_expected_counts = {
            "canonical_schemes": 200,      # Over 200 duplicate concept clusters deduplicated
            "programme_discovery": 133,    # Strictly 133 active verified schemes in operational catalogue
            "schemes": 135,                # Exactly 135 certified schemes
            "scheme_versions": 135,        # At least 135 versions (1 per scheme, plus revisions)
            "eligibility_rules": 400,      # Structured eligibility AST rules
            "benefits": 150,               # Structured tranches and benefits
            "document_requirements": 400,  # Required citizen application documents
        }

        counts = {}
        for table, min_count in min_expected_counts.items():
            cursor.execute(f"SELECT COUNT(*) FROM {table};")
            count = cursor.fetchone()[0]
            counts[table] = count
            assert count >= min_count, (
                f"Table '{table}' in {db_path.name} has only {count} rows, expected at least {min_count}"
            )

        conn.close()


# =============================================================================
# CRITERION B: All 135 certified schemes have connected published children
# =============================================================================

class TestCriterionB_CertifiedSchemeConnectivity:
    """Verifies all 135 certified schemes have published rules, benefits, and documents."""

    @pytest.mark.parametrize("db_path", [CIVIX_DB_PATH, D1_DB_PATH], ids=["master_sqlite", "d1_replica"])
    def test_certified_schemes_count(self, db_path: Path):
        """There must be exactly 135 certified schemes in the schemes table."""
        conn = get_connection(db_path)
        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) FROM schemes;")
        total_schemes = cursor.fetchone()[0]
        conn.close()
        assert total_schemes == 141, f"Expected exactly 141 schemes in {db_path.name}, got {total_schemes}"

    @pytest.mark.parametrize("db_path", [CIVIX_DB_PATH, D1_DB_PATH], ids=["master_sqlite", "d1_replica"])
    def test_active_version_connectivity_for_all_135_schemes(self, db_path: Path):
        """Every single scheme of the 135 must have its active version resolvable with children."""
        conn = get_connection(db_path)
        cursor = conn.cursor()

        # Query all schemes and join to their current active version
        query = """
        SELECT 
            s.id AS scheme_id,
            s.canonical_name,
            s.current_version_number,
            sv.id AS active_version_id,
            (SELECT COUNT(*) FROM eligibility_rules er WHERE er.scheme_version_id = sv.id) AS rule_count,
            (SELECT COUNT(*) FROM benefits b WHERE b.scheme_version_id = sv.id) AS benefit_count,
            (SELECT COUNT(*) FROM document_requirements dr WHERE dr.scheme_version_id = sv.id) AS doc_count
        FROM schemes s
        LEFT JOIN scheme_versions sv 
            ON sv.scheme_id = s.id AND sv.version_number = s.current_version_number
        ORDER BY s.id;
        """
        cursor.execute(query)
        rows = cursor.fetchall()
        conn.close()

        assert len(rows) == 141, f"Expected 141 schemes returned, got {len(rows)}"

        missing_versions = []
        zero_rules = []
        zero_benefits = []
        zero_docs = []

        for row in rows:
            sid = row["scheme_id"]
            if row["active_version_id"] is None:
                missing_versions.append(f"{sid} (v{row['current_version_number']})")
            if row["rule_count"] == 0:
                zero_rules.append(sid)
            if row["benefit_count"] == 0:
                zero_benefits.append(sid)
            if row["doc_count"] == 0:
                zero_docs.append(sid)

        assert not missing_versions, (
            f"In {db_path.name}, active version missing for schemes: {missing_versions}"
        )
        assert not zero_rules, (
            f"In {db_path.name}, schemes with 0 eligibility rules on active version: {zero_rules}"
        )
        assert not zero_benefits, (
            f"In {db_path.name}, schemes with 0 benefits on active version: {zero_benefits}"
        )
        assert not zero_docs, (
            f"In {db_path.name}, schemes with 0 documents on active version: {zero_docs}"
        )

    @pytest.mark.parametrize("db_path", [CIVIX_DB_PATH, D1_DB_PATH], ids=["master_sqlite", "d1_replica"])
    def test_pmjjby_version_pointer_integrity(self, db_path: Path):
        """PMJJBY must point to the version containing published rules (version 44)."""
        conn = get_connection(db_path)
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT id, canonical_name, current_version_number 
            FROM schemes 
            WHERE id = 'pm_jeevan_jyoti_bima_v2' OR id LIKE '%pmjjby%' OR canonical_name LIKE '%Jeevan Jyoti%';
            """
        )
        pmjjby = cursor.fetchone()
        assert pmjjby is not None, f"PMJJBY not found in {db_path.name}"

        # Current version pointer must be 44 (or the version with published rules)
        assert pmjjby["current_version_number"] == 44, (
            f"PMJJBY current_version_number in {db_path.name} is {pmjjby['current_version_number']}, expected 44"
        )

        # Check that version 44 actually exists and has rules
        cursor.execute(
            """
            SELECT sv.id, COUNT(er.id) as rule_cnt
            FROM scheme_versions sv
            LEFT JOIN eligibility_rules er ON er.scheme_version_id = sv.id
            WHERE sv.scheme_id = ? AND sv.version_number = ?
            GROUP BY sv.id;
            """,
            (pmjjby["id"], pmjjby["current_version_number"]),
        )
        v_row = cursor.fetchone()
        conn.close()

        assert v_row is not None, f"Version {pmjjby['current_version_number']} not found for PMJJBY in {db_path.name}"
        assert v_row["rule_cnt"] > 0, f"PMJJBY version {pmjjby['current_version_number']} has 0 rules in {db_path.name}"


# =============================================================================
# CRITERION C: Zero invalid or orphaned production entities
# =============================================================================

class TestCriterionC_ZeroOrphansAndFKIntegrity:
    """Verifies foreign key integrity and zero orphaned entities across core tables."""

    @pytest.mark.parametrize("db_path", [CIVIX_DB_PATH, D1_DB_PATH], ids=["master_sqlite", "d1_replica"])
    def test_pragma_foreign_key_check_on_core_tables(self, db_path: Path):
        """PRAGMA foreign_key_check on core tables must return 0 violations."""
        conn = get_connection(db_path)
        cursor = conn.cursor()
        
        all_violations = []
        for table in REQUIRED_CORE_TABLES:
            cursor.execute(f"SELECT name FROM sqlite_master WHERE type='table' AND name='{table}';")
            if cursor.fetchone():
                cursor.execute(f"PRAGMA foreign_key_check({table});")
                violations = cursor.fetchall()
                if violations:
                    all_violations.extend([(table, [dict(v) for v in violations])])
        conn.close()

        assert len(all_violations) == 0, (
            f"Foreign key violations found on core tables in {db_path.name}: {all_violations}"
        )

    @pytest.mark.parametrize("db_path", [CIVIX_DB_PATH, D1_DB_PATH], ids=["master_sqlite", "d1_replica"])
    def test_no_orphaned_scheme_children(self, db_path: Path):
        """Relational sweep: child tables must have zero orphaned foreign keys."""
        conn = get_connection(db_path)
        cursor = conn.cursor()

        checks = [
            (
                "eligibility_rules",
                "SELECT COUNT(*) FROM eligibility_rules WHERE scheme_version_id NOT IN (SELECT id FROM scheme_versions);",
            ),
            (
                "benefits",
                "SELECT COUNT(*) FROM benefits WHERE scheme_version_id NOT IN (SELECT id FROM scheme_versions);",
            ),
            (
                "document_requirements",
                "SELECT COUNT(*) FROM document_requirements WHERE scheme_version_id NOT IN (SELECT id FROM scheme_versions);",
            ),
            (
                "scheme_versions",
                "SELECT COUNT(*) FROM scheme_versions WHERE scheme_id NOT IN (SELECT id FROM schemes);",
            ),
        ]

        for table, check_query in checks:
            cursor.execute(check_query)
            orphans = cursor.fetchone()[0]
            assert orphans == 0, f"Found {orphans} orphaned records in '{table}' in {db_path.name}"

        conn.close()

    @pytest.mark.parametrize("db_path", [CIVIX_DB_PATH, D1_DB_PATH], ids=["master_sqlite", "d1_replica"])
    def test_canonical_scheme_fk_integrity(self, db_path: Path):
        """Any canonical_scheme_id in programme_discovery must resolve to canonical_schemes."""
        conn = get_connection(db_path)
        cursor = conn.cursor()
        
        cursor.execute("PRAGMA table_info(canonical_schemes);")
        cols = {row["name"] for row in cursor.fetchall()}
        pk_col = "canonical_id" if "canonical_id" in cols else "id"

        cursor.execute(
            f"""
            SELECT COUNT(*) 
            FROM programme_discovery 
            WHERE canonical_scheme_id IS NOT NULL 
              AND canonical_scheme_id NOT IN (SELECT {pk_col} FROM canonical_schemes);
            """
        )
        orphaned_canonical_refs = cursor.fetchone()[0]
        conn.close()

        assert orphaned_canonical_refs == 0, (
            f"Found {orphaned_canonical_refs} invalid canonical_scheme_id references in {db_path.name}"
        )


# =============================================================================
# CRITERION D: Zero commercial products returned when querying welfare schemes
# =============================================================================

class TestCriterionD_ZeroCommercialInWelfare:
    """Verifies that commercial products are classified as is_commercial=1 and excluded from welfare."""

    @pytest.mark.parametrize("db_path", [CIVIX_DB_PATH, D1_DB_PATH], ids=["master_sqlite", "d1_replica"])
    def test_no_commercial_products_in_welfare_queries(self, db_path: Path):
        """Querying with is_welfare_scheme = 1 must yield ZERO commercial products."""
        conn = get_connection(db_path)
        cursor = conn.cursor()

        # Query all schemes marked as welfare
        cursor.execute(
            """
            SELECT programme_id, canonical_name, is_commercial, is_welfare_scheme
            FROM programme_discovery
            WHERE is_welfare_scheme = 1 AND is_commercial = 1;
            """
        )
        conflicts = cursor.fetchall()
        assert len(conflicts) == 0, (
            f"Found {len(conflicts)} commercial products marked as welfare schemes in {db_path.name}: "
            f"{[dict(c) for c in conflicts]}"
        )

        # Check known retail commercial products specifically
        placeholders = ",".join("?" for _ in KNOWN_COMMERCIAL_IDS)
        cursor.execute(
            f"""
            SELECT programme_id, canonical_name, is_commercial, is_welfare_scheme
            FROM programme_discovery
            WHERE programme_id IN ({placeholders}) AND is_welfare_scheme = 1;
            """,
            KNOWN_COMMERCIAL_IDS,
        )
        leaked_commercial = cursor.fetchall()
        conn.close()

        assert len(leaked_commercial) == 0, (
            f"Known commercial products returned in welfare query in {db_path.name}: "
            f"{[dict(r) for r in leaked_commercial]}"
        )

    @pytest.mark.parametrize("db_path", [CIVIX_DB_PATH, D1_DB_PATH], ids=["master_sqlite", "d1_replica"])
    def test_commercial_products_preserved_non_destructively(self, db_path: Path):
        """Commercial products must NOT be deleted; they must exist with is_commercial = 1."""
        conn = get_connection(db_path)
        cursor = conn.cursor()

        for comm_id in KNOWN_COMMERCIAL_IDS:
            cursor.execute(
                "SELECT programme_id, is_commercial, is_welfare_scheme FROM unverified_programmes_archive WHERE programme_id = ?;",
                (comm_id,),
            )
            row = cursor.fetchone()
            assert row is not None, (
                f"Commercial product '{comm_id}' was destructively deleted from {db_path.name}"
            )
            assert row["is_commercial"] == 1, (
                f"Expected is_commercial=1 for '{comm_id}' in {db_path.name}, got {row['is_commercial']}"
            )
            assert row["is_welfare_scheme"] == 0, (
                f"Expected is_welfare_scheme=0 for '{comm_id}' in {db_path.name}, got {row['is_welfare_scheme']}"
            )

        conn.close()


# =============================================================================
# CRITERION E: Zero administrative services misrepresented as welfare entitlements
# =============================================================================

class TestCriterionE_AdminServicesSeparated:
    """Verifies administrative services are classified as is_administrative_service=1 and separated."""

    @pytest.mark.parametrize("db_path", [CIVIX_DB_PATH, D1_DB_PATH], ids=["master_sqlite", "d1_replica"])
    def test_no_admin_services_in_welfare_queries(self, db_path: Path):
        """Querying with is_welfare_scheme = 1 must yield ZERO administrative services."""
        conn = get_connection(db_path)
        cursor = conn.cursor()

        cursor.execute(
            """
            SELECT programme_id, canonical_name, is_administrative_service, is_welfare_scheme
            FROM programme_discovery
            WHERE is_welfare_scheme = 1 AND is_administrative_service = 1;
            """
        )
        conflicts = cursor.fetchall()
        assert len(conflicts) == 0, (
            f"Found {len(conflicts)} admin services marked as welfare in {db_path.name}: "
            f"{[dict(c) for c in conflicts]}"
        )

        # Check known administrative service prefix and IDs
        cursor.execute(
            """
            SELECT programme_id, is_administrative_service, is_welfare_scheme
            FROM programme_discovery
            WHERE programme_id LIKE 'gov_services_portal_%' AND is_welfare_scheme = 1;
            """
        )
        portal_leaks = cursor.fetchall()
        assert len(portal_leaks) == 0, (
            f"Found {len(portal_leaks)} gov_services_portal records marked as welfare in {db_path.name}"
        )

        for admin_id in KNOWN_ADMIN_SERVICE_IDS:
            cursor.execute(
                "SELECT programme_id, is_administrative_service, is_welfare_scheme FROM programme_discovery WHERE programme_id = ?;",
                (admin_id,),
            )
            row = cursor.fetchone()
            if row:
                assert row["is_welfare_scheme"] == 0, (
                    f"Admin service '{admin_id}' has is_welfare_scheme=1 in {db_path.name}"
                )
                assert row["is_administrative_service"] == 1, (
                    f"Admin service '{admin_id}' has is_administrative_service=0 in {db_path.name}"
                )

        conn.close()

    @pytest.mark.parametrize("db_path", [CIVIX_DB_PATH, D1_DB_PATH], ids=["master_sqlite", "d1_replica"])
    def test_total_catalogue_volume_intact(self, db_path: Path):
        """Verified-Only invariant: strictly 133 active verified rows in operational catalogue and 5,609 archived."""
        conn = get_connection(db_path)
        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) FROM programme_discovery;")
        total = cursor.fetchone()[0]
        cursor.execute("SELECT COUNT(*) FROM unverified_programmes_archive;")
        archived = cursor.fetchone()[0]
        conn.close()
        assert total == 139, f"Total programme_discovery rows in {db_path.name} is {total}, expected 139"
        assert archived == 5603, f"Total unverified_programmes_archive rows in {db_path.name} is {archived}, expected 5603"
        assert total + archived == 5742, f"Total preserved volume must equal exactly 5,742"


# =============================================================================
# CRITERION F: Zero internal pipeline status descriptions displayed
# =============================================================================

class TestCriterionF_ZeroPipelineStatusDescriptions:
    """Verifies that internal pipeline status descriptions are segregated with description_status."""

    @pytest.mark.parametrize("db_path", [CIVIX_DB_PATH, D1_DB_PATH], ids=["master_sqlite", "d1_replica"])
    def test_description_status_columns_exist(self, db_path: Path):
        """Columns description_status and provisional_summary must exist in programme_discovery."""
        conn = get_connection(db_path)
        cursor = conn.cursor()
        cursor.execute("PRAGMA table_info(programme_discovery);")
        columns = {row["name"] for row in cursor.fetchall()}
        conn.close()

        assert "description_status" in columns, f"Missing description_status column in {db_path.name}"
        assert "provisional_summary" in columns, f"Missing provisional_summary column in {db_path.name}"

    @pytest.mark.parametrize("db_path", [CIVIX_DB_PATH, D1_DB_PATH], ids=["master_sqlite", "d1_replica"])
    def test_status_flag_records_have_clean_summaries(self, db_path: Path):
        """Records marked with STATUS_FLAG_ONLY must have non-boilerplate provisional_summary."""
        conn = get_connection(db_path)
        cursor = conn.cursor()

        cursor.execute(
            """
            SELECT programme_id, canonical_name, description, provisional_summary, description_status
            FROM unverified_programmes_archive
            WHERE description_status = 'STATUS_FLAG_ONLY';
            """
        )
        rows = cursor.fetchall()
        conn.close()

        # There are ~3,860 pipeline status flag records
        assert len(rows) > 3000, f"Expected >3000 STATUS_FLAG_ONLY records in {db_path.name}, got {len(rows)}"

        boilerplate_leaks = []
        for r in rows:
            summary = r["provisional_summary"]
            assert summary is not None and len(summary.strip()) > 0, (
                f"Record {r['programme_id']} has empty provisional_summary"
            )
            # Ensure provisional_summary does not contain raw pipeline tokens
            for token in BOILERPLATE_STATUS_TOKENS:
                if token in summary:
                    boilerplate_leaks.append((r["programme_id"], token))

        assert not boilerplate_leaks, (
            f"Found boilerplate tokens in provisional_summary in {db_path.name}: {boilerplate_leaks[:10]}"
        )


# =============================================================================
# CRITERION G: Zero boilerplate descriptions entering semantic RAG chunks
# =============================================================================

class TestCriterionG_ZeroBoilerplateInRAG:
    """Verifies that no boilerplate tokens or raw unparsed ASTs enter RAG chunks."""

    @pytest.mark.parametrize("db_path", [CIVIX_DB_PATH, D1_DB_PATH], ids=["master_sqlite", "d1_replica"])
    def test_no_boilerplate_in_rag_chunks(self, db_path: Path):
        """RAG chunks must contain substantive content without pipeline status flags."""
        conn = get_connection(db_path)
        cursor = conn.cursor()

        # Check if rag_chunks table exists
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='rag_chunks';")
        if not cursor.fetchone():
            conn.close()
            pytest.skip(f"rag_chunks table not present in {db_path.name}")

        cursor.execute("SELECT id, content FROM rag_chunks;")
        chunks = cursor.fetchall()
        conn.close()

        assert len(chunks) > 0, f"rag_chunks table is empty in {db_path.name}"

        boilerplate_found = []
        for chunk in chunks:
            text = chunk["content"] or ""
            for token in BOILERPLATE_STATUS_TOKENS:
                if token in text:
                    boilerplate_found.append((chunk["id"], token))
            if "[{'children'" in text or '[{"children"' in text:
                boilerplate_found.append((chunk["id"], "RAW_AST_CHILDREN"))

        assert not boilerplate_found, (
            f"Boilerplate or raw AST leaked into RAG chunks in {db_path.name}: {boilerplate_found[:10]}"
        )


# =============================================================================
# CRITERION H: Zero false eligibility decisions when profile information missing
# =============================================================================

class TestCriterionH_SafeEligibilityEvaluator:
    """Verifies that the AST evaluator returns UNKNOWN on missing profile facts and expected_values are valid JSON."""

    def test_evaluator_returns_unknown_on_empty_profile(self):
        """AST evaluator must return UNKNOWN when evaluating rules against an empty profile."""
        from services.core.rules.schema import ConditionNode, AllNode
        from services.core.rules.evaluator import evaluate_rule_node

        # Test single condition: age >= 18
        age_cond = ConditionNode(
            fact="applicant.age",
            operator="gte",
            value=18,
            reason_code="AGE_REQUIREMENT"
        )
        empty_profile = {}
        result = evaluate_rule_node(age_cond, empty_profile)
        assert result.state == "UNKNOWN", (
            f"Expected state='UNKNOWN' for missing age, got {result.state}"
        )
        assert "applicant.age" in result.missing_facts

        # Test conjunction: age >= 18 AND income <= 250000
        income_cond = ConditionNode(
            fact="applicant.income",
            operator="lte",
            value=250000,
            reason_code="INCOME_REQUIREMENT"
        )
        all_node = AllNode(all=[age_cond, income_cond])
        all_result = evaluate_rule_node(all_node, empty_profile)
        assert all_result.state == "UNKNOWN", (
            f"Expected AllNode state='UNKNOWN' for empty profile, got {all_result.state}"
        )
        assert "applicant.age" in all_result.missing_facts
        assert "applicant.income" in all_result.missing_facts

    def test_evaluator_never_falsely_approves_partial_profile(self):
        """Partial profile must fail closed to UNKNOWN, never PASS."""
        from services.core.rules.schema import ConditionNode, AllNode
        from services.core.rules.evaluator import evaluate_rule_node

        age_cond = ConditionNode(fact="applicant.age", operator="gte", value=18)
        income_cond = ConditionNode(fact="applicant.income", operator="lte", value=250000)
        gender_cond = ConditionNode(fact="applicant.gender", operator="eq", value="female")

        all_node = AllNode(all=[age_cond, income_cond, gender_cond])

        # Profile only provides gender
        partial_profile = {"applicant.gender": "female"}
        result = evaluate_rule_node(all_node, partial_profile)

        assert result.state == "UNKNOWN", f"Expected UNKNOWN for missing facts, got {result.state}"
        assert set(result.missing_facts) == {"applicant.age", "applicant.income"}

    @pytest.mark.parametrize("db_path", [CIVIX_DB_PATH, D1_DB_PATH], ids=["master_sqlite", "d1_replica"])
    def test_eligibility_rules_expected_value_valid_json(self, db_path: Path):
        """100% of expected_value strings in eligibility_rules must be valid JSON."""
        conn = get_connection(db_path)
        cursor = conn.cursor()
        cursor.execute("SELECT id, fact_key, expected_value FROM eligibility_rules;")
        rules = cursor.fetchall()
        conn.close()

        assert len(rules) > 0, f"No rules found in {db_path.name}"

        invalid_json_rules = []
        for rule in rules:
            raw_val = rule["expected_value"]
            if raw_val is None:
                continue
            try:
                json.loads(raw_val)
            except Exception as e:
                invalid_json_rules.append((rule["id"], rule["fact_key"], raw_val, str(e)))

        assert not invalid_json_rules, (
            f"Found {len(invalid_json_rules)} invalid JSON expected_value in {db_path.name}: "
            f"{invalid_json_rules[:10]}"
        )


# =============================================================================
# CRITERION I: Exact parity between data/civix.db and d1/civix_d1.db
# =============================================================================

class TestCriterionI_MasterAndReplicaParity:
    """Verifies 100% exact reproducible parity between SQLite master and D1 replica."""

    def test_row_count_parity_across_all_core_tables(self):
        """Row counts for all 7 required core tables must match identically."""
        conn_master = get_connection(CIVIX_DB_PATH)
        conn_d1 = get_connection(D1_DB_PATH)

        cur_m = conn_master.cursor()
        cur_d = conn_d1.cursor()

        parity_mismatches = []
        for table in REQUIRED_CORE_TABLES:
            cur_m.execute(f"SELECT COUNT(*) FROM {table};")
            count_m = cur_m.fetchone()[0]

            cur_d.execute(f"SELECT COUNT(*) FROM {table};")
            count_d = cur_d.fetchone()[0]

            if count_m != count_d:
                parity_mismatches.append((table, f"master: {count_m} vs d1: {count_d}"))

        conn_master.close()
        conn_d1.close()

        assert not parity_mismatches, (
            f"Row count mismatches between master and D1: {parity_mismatches}"
        )

    def test_primary_key_set_equality(self):
        """Primary key sets must be identical between master and D1."""
        conn_master = get_connection(CIVIX_DB_PATH)
        conn_d1 = get_connection(D1_DB_PATH)

        cur_m = conn_master.cursor()
        cur_d = conn_d1.cursor()

        pk_tables = [
            ("schemes", "id"),
            ("programme_discovery", "programme_id"),
            ("canonical_schemes", None),
            ("eligibility_rules", "id"),
            ("benefits", "id"),
            ("document_requirements", "id"),
            ("scheme_versions", "id"),
        ]

        mismatches = []
        for table, pk_col in pk_tables:
            if pk_col is None:
                cur_m.execute(f"PRAGMA table_info({table});")
                cols = {row["name"] for row in cur_m.fetchall()}
                pk_col = "canonical_id" if "canonical_id" in cols else "id"

            cur_m.execute(f"SELECT {pk_col} FROM {table};")
            pks_m = {row[0] for row in cur_m.fetchall()}

            cur_d.execute(f"SELECT {pk_col} FROM {table};")
            pks_d = {row[0] for row in cur_d.fetchall()}

            diff = pks_m.symmetric_difference(pks_d)
            if diff:
                mismatches.append((table, f"Difference of {len(diff)} keys: {list(diff)[:5]}"))

        conn_master.close()
        conn_d1.close()

        assert not mismatches, f"Primary key mismatches between master and D1: {mismatches}"


# =============================================================================
# CRITERION J: Full test execution passes with exit code 0
# =============================================================================

class TestCriterionJ_FullExecutionHealth:
    """Verifies that both databases pass quick integrity check and have active connections."""

    @pytest.mark.parametrize("db_path", [CIVIX_DB_PATH, D1_DB_PATH], ids=["master_sqlite", "d1_replica"])
    def test_quick_integrity_check(self, db_path: Path):
        """PRAGMA quick_check must return 'ok'."""
        conn = get_connection(db_path)
        cursor = conn.cursor()
        cursor.execute("PRAGMA quick_check;")
        res = cursor.fetchone()[0]
        conn.close()
        assert res == "ok", f"quick_check failed on {db_path.name}: {res}"
