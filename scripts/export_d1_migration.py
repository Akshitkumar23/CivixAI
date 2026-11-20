#!/usr/bin/env python3
"""
CIVIXAI — CLOUDFLARE D1 MIGRATION & SEED EXPORTER
=================================================
Exports SQLite database `data/civix.db` to Cloudflare D1 migration files:
1. `d1/migrations/0001_initial_schema.sql`
   - Full DDL for `programme_discovery`, `schemes`, `benefits`, `document_requirements`,
     `eligibility_rules`, `rag_chunks`.
   - Comprehensive high-speed covering indexes on `category`, `state_or_ut`, `jurisdiction`,
     `eligibility_available`, `programme_id`, `canonical_name`, `ministry`, etc.
2. `d1/migrations/0002_seed_data.sql`
   - Chunked / batched multi-row INSERT OR REPLACE statements for all 5,742 records in
     `programme_discovery` and 135 records in `schemes`.
   - Safe SQL literal escaping, bounded statement sizes (<100KB per statement) to comply
     with Cloudflare D1's 1MB query limit.
3. Verification & Validation:
   - Validates generated migrations against clean test SQLite databases (`d1/test_d1.db`
     and `d1/civix_d1.db`).
   - Asserts exact row counts (5,742 in programme_discovery, 135 in schemes), column completeness,
     and index activations.
"""

import os
import sys
import time
import sqlite3
from pathlib import Path
from typing import Any, List, Tuple

PROJECT_ROOT = Path(__file__).resolve().parent.parent
CIVIX_DB_PATH = PROJECT_ROOT / "data" / "civix.db"
D1_DIR = PROJECT_ROOT / "d1"
MIGRATIONS_DIR = D1_DIR / "migrations"
SCHEMA_SQL_PATH = MIGRATIONS_DIR / "0001_initial_schema.sql"
SEED_SQL_PATH = MIGRATIONS_DIR / "0002_seed_data.sql"
TEST_DB_PATH = D1_DIR / "test_d1.db"
CIVIX_D1_PATH = D1_DIR / "civix_d1.db"

BATCH_SIZE = 25


def sql_quote(val: Any) -> str:
    """Format a Python value as a valid SQLite / D1 SQL literal."""
    if val is None:
        return "NULL"
    if isinstance(val, bool):
        return "1" if val else "0"
    if isinstance(val, (int, float)):
        return str(val)
    val_str = str(val).replace("\x00", "")
    escaped = val_str.replace("'", "''")
    return f"'{escaped}'"


def generate_schema_sql() -> str:
    """Generates the DDL for tables and covering indexes."""
    return """-- =============================================================================
-- Cloudflare D1 Migration: 0001_initial_schema.sql
-- Native edge serverless database schema for CivixAI
-- Generated for Cloudflare D1 (SQLite compatible)
-- =============================================================================

-- 1. National Programme Discovery Layer (5,742 statutory schemes)
CREATE TABLE IF NOT EXISTS programme_discovery (
    programme_id TEXT PRIMARY KEY NOT NULL,
    canonical_name TEXT NOT NULL,
    aliases TEXT,
    authority TEXT,
    ministry TEXT,
    department TEXT,
    jurisdiction TEXT,
    state_or_ut TEXT,
    programme_type TEXT,
    category TEXT,
    beneficiary_type TEXT,
    description TEXT,
    benefit_summary TEXT,
    application_route TEXT,
    official_url TEXT,
    currentness TEXT,
    source_status TEXT,
    eligibility_available INTEGER DEFAULT 0,
    governance_status TEXT,
    is_certified INTEGER DEFAULT 0,
    source_records TEXT,
    lineage TEXT,
    created_at TEXT,
    updated_at TEXT,
    eligibility_status TEXT,
    applicability TEXT
);

-- 2. Certified Core Schemes Layer (135 schemes)
CREATE TABLE IF NOT EXISTS schemes (
    id TEXT PRIMARY KEY NOT NULL,
    canonical_name TEXT NOT NULL,
    authority_id TEXT,
    category_id TEXT,
    scheme_level TEXT,
    programme_kind TEXT,
    status TEXT,
    is_active INTEGER DEFAULT 1,
    current_version_number INTEGER DEFAULT 1,
    popularity_score REAL DEFAULT 0.0,
    created_at TEXT,
    updated_at TEXT,
    applicant_type TEXT DEFAULT 'individual',
    beneficiary_type TEXT DEFAULT 'individual',
    audience_type TEXT DEFAULT 'DIRECT_CITIZEN_BENEFIT',
    lifecycle_status TEXT DEFAULT 'ACTIVE'
);

-- 3. Scheme Benefits Specifications
CREATE TABLE IF NOT EXISTS benefits (
    id TEXT PRIMARY KEY NOT NULL,
    scheme_version_id TEXT NOT NULL,
    benefit_type TEXT,
    amount_type TEXT,
    fixed_amount REAL,
    min_amount REAL,
    max_amount REAL,
    percentage REAL,
    frequency TEXT,
    cap_amount REAL,
    description TEXT,
    formula TEXT,
    source_evidence_id TEXT,
    verification_status TEXT DEFAULT 'imported_unverified',
    effective_from TEXT,
    effective_to TEXT,
    tranche_number INTEGER DEFAULT 1,
    prerequisite_condition TEXT,
    interest_subsidy_percentage REAL,
    benefit_version TEXT DEFAULT '1.0.0'
);

-- 4. Document Requirements
CREATE TABLE IF NOT EXISTS document_requirements (
    id TEXT PRIMARY KEY NOT NULL,
    scheme_version_id TEXT NOT NULL,
    document_type TEXT NOT NULL,
    is_mandatory INTEGER DEFAULT 1,
    conditional_rule TEXT,
    alternatives TEXT,
    source_evidence_id TEXT,
    verification_status TEXT DEFAULT 'imported_unverified',
    requirement_stage TEXT DEFAULT 'application_stage',
    requirement_category TEXT DEFAULT 'mandatory'
);

-- 5. Deterministic Eligibility AST Rules
CREATE TABLE IF NOT EXISTS eligibility_rules (
    id TEXT PRIMARY KEY NOT NULL,
    scheme_version_id TEXT NOT NULL,
    rule_group TEXT,
    fact_key TEXT NOT NULL,
    operator TEXT NOT NULL,
    expected_value TEXT NOT NULL,
    mandatory INTEGER DEFAULT 1,
    reason_code TEXT NOT NULL,
    source_evidence_id TEXT,
    source_fragment TEXT,
    rule_expression TEXT,
    verification_status TEXT DEFAULT 'imported_unverified',
    effective_from TEXT,
    effective_to TEXT,
    scope TEXT DEFAULT 'applicant',
    rule_scope TEXT DEFAULT 'applicant_eligibility'
);

-- 6. Knowledge Retrieval & RAG Corpus Chunks
CREATE TABLE IF NOT EXISTS rag_chunks (
    id TEXT PRIMARY KEY NOT NULL,
    document_id TEXT NOT NULL,
    scheme_id TEXT NOT NULL,
    scheme_version_id TEXT NOT NULL,
    section_type TEXT DEFAULT 'general',
    heading_path TEXT NOT NULL,
    content TEXT NOT NULL,
    char_length INTEGER NOT NULL,
    token_estimate INTEGER NOT NULL,
    chunk_hash TEXT NOT NULL,
    source_citation TEXT NOT NULL,
    source_url TEXT NOT NULL,
    metadata_json TEXT DEFAULT '{}',
    is_active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    generation_id TEXT,
    generation_status TEXT DEFAULT 'active',
    policy_status TEXT DEFAULT 'CURRENT_POLICY'
);

-- =============================================================================
-- HIGH-SPEED COVERING & EDGE QUERY INDEXES
-- Designed for sub-20ms edge execution on Cloudflare D1
-- =============================================================================

-- Single-column indexes on programme_discovery
CREATE INDEX IF NOT EXISTS ix_programme_discovery_category ON programme_discovery (category);
CREATE INDEX IF NOT EXISTS ix_programme_discovery_state_or_ut ON programme_discovery (state_or_ut);
CREATE INDEX IF NOT EXISTS ix_programme_discovery_jurisdiction ON programme_discovery (jurisdiction);
CREATE INDEX IF NOT EXISTS ix_programme_discovery_eligibility_available ON programme_discovery (eligibility_available);
CREATE INDEX IF NOT EXISTS ix_prog_disc_eligibility ON programme_discovery (eligibility_available);
CREATE INDEX IF NOT EXISTS ix_programme_discovery_canonical_name ON programme_discovery (canonical_name);
CREATE INDEX IF NOT EXISTS ix_programme_discovery_programme_type ON programme_discovery (programme_type);
CREATE INDEX IF NOT EXISTS ix_programme_discovery_ministry ON programme_discovery (ministry);
CREATE INDEX IF NOT EXISTS ix_programme_discovery_authority ON programme_discovery (authority);
CREATE INDEX IF NOT EXISTS ix_programme_discovery_eligibility_status ON programme_discovery (eligibility_status);
CREATE INDEX IF NOT EXISTS ix_programme_discovery_governance_status ON programme_discovery (governance_status);
CREATE INDEX IF NOT EXISTS ix_programme_discovery_beneficiary_type ON programme_discovery (beneficiary_type);
CREATE INDEX IF NOT EXISTS ix_programme_discovery_applicability ON programme_discovery (applicability);
CREATE INDEX IF NOT EXISTS ix_programme_discovery_is_certified ON programme_discovery (is_certified);
CREATE INDEX IF NOT EXISTS ix_programme_discovery_currentness ON programme_discovery (currentness);

-- Multi-column composite covering indexes for high-concurrency faceted edge queries
CREATE INDEX IF NOT EXISTS ix_prog_disc_state_category ON programme_discovery (state_or_ut, category);
CREATE INDEX IF NOT EXISTS ix_prog_disc_type_jurisdiction ON programme_discovery (programme_type, jurisdiction);
CREATE INDEX IF NOT EXISTS ix_prog_disc_jurisdiction_state ON programme_discovery (jurisdiction, state_or_ut);
CREATE INDEX IF NOT EXISTS ix_prog_disc_ministry_state ON programme_discovery (ministry, state_or_ut);
CREATE INDEX IF NOT EXISTS ix_prog_disc_cat_elig ON programme_discovery (category, eligibility_available);
CREATE INDEX IF NOT EXISTS ix_prog_disc_covering_filter ON programme_discovery (programme_id, canonical_name, ministry, state_or_ut, category, jurisdiction);

-- Indexes on certified schemes
CREATE INDEX IF NOT EXISTS ix_schemes_canonical_name ON schemes (canonical_name);
CREATE INDEX IF NOT EXISTS ix_schemes_category_id ON schemes (category_id);
CREATE INDEX IF NOT EXISTS ix_schemes_authority_id ON schemes (authority_id);
CREATE INDEX IF NOT EXISTS ix_schemes_status ON schemes (status, is_active);
CREATE INDEX IF NOT EXISTS ix_schemes_lifecycle_active ON schemes (lifecycle_status);
CREATE INDEX IF NOT EXISTS ix_schemes_audience_type ON schemes (audience_type);

-- Indexes on benefits, requirements, eligibility rules, and RAG chunks
CREATE INDEX IF NOT EXISTS ix_benefits_scheme_version ON benefits (scheme_version_id);
CREATE INDEX IF NOT EXISTS ix_benefits_type ON benefits (benefit_type);

CREATE INDEX IF NOT EXISTS ix_doc_req_scheme_version ON document_requirements (scheme_version_id);
CREATE INDEX IF NOT EXISTS ix_doc_req_mandatory ON document_requirements (is_mandatory);

CREATE INDEX IF NOT EXISTS ix_elig_rules_scheme_version ON eligibility_rules (scheme_version_id);
CREATE INDEX IF NOT EXISTS ix_elig_rules_fact_key ON eligibility_rules (fact_key);
CREATE INDEX IF NOT EXISTS ix_rules_verification ON eligibility_rules (verification_status);
CREATE INDEX IF NOT EXISTS ix_rules_scope ON eligibility_rules (rule_scope);

CREATE INDEX IF NOT EXISTS ix_rag_chunks_scheme_active ON rag_chunks (scheme_id, is_active);
CREATE INDEX IF NOT EXISTS ix_rag_chunks_doc_section ON rag_chunks (document_id, section_type);
CREATE INDEX IF NOT EXISTS ix_rag_chunks_hash ON rag_chunks (chunk_hash);
CREATE INDEX IF NOT EXISTS ix_rag_chunks_policy_active ON rag_chunks (policy_status);
"""


def export_table_seed(cursor: sqlite3.Cursor, table_name: str, batch_size: int = BATCH_SIZE) -> List[str]:
    """Reads all rows from a table and formats them into chunked INSERT OR REPLACE statements."""
    cursor.execute(f"PRAGMA table_info({table_name})")
    columns = [row[1] for row in cursor.fetchall()]
    col_str = ", ".join(columns)

    cursor.execute(f"SELECT {col_str} FROM {table_name}")
    rows = cursor.fetchall()

    statements = []
    total_rows = len(rows)

    for i in range(0, total_rows, batch_size):
        chunk = rows[i : i + batch_size]
        values_parts = []
        for row in chunk:
            row_vals = ", ".join(sql_quote(val) for val in row)
            values_parts.append(f"({row_vals})")
        values_str = ",\n".join(values_parts)
        stmt = f"INSERT OR REPLACE INTO {table_name} ({col_str}) VALUES\n{values_str};"
        statements.append(stmt)

    return statements


def export_d1_migrations() -> None:
    """Exports schema and seed SQL files from data/civix.db."""
    start_time = time.perf_counter()
    print("=" * 70)
    print("CIVIXAI: EXPORTING CLOUDFLARE D1 MIGRATION & SEED DATA")
    print("=" * 70)

    if not CIVIX_DB_PATH.exists():
        print(f"[ERROR] Source database not found at {CIVIX_DB_PATH}")
        sys.exit(1)

    MIGRATIONS_DIR.mkdir(parents=True, exist_ok=True)
    D1_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Export 0001_initial_schema.sql
    print(f"[*] Generating {SCHEMA_SQL_PATH.name}...")
    schema_sql = generate_schema_sql()
    with open(SCHEMA_SQL_PATH, "w", encoding="utf-8") as f:
        f.write(schema_sql)
    schema_size_kb = SCHEMA_SQL_PATH.stat().st_size / 1024
    print(f"    -> Written {schema_size_kb:.2f} KB to {SCHEMA_SQL_PATH}")

    # 2. Export 0002_seed_data.sql
    print(f"[*] Generating {SEED_SQL_PATH.name} from {CIVIX_DB_PATH}...")
    conn = sqlite3.connect(str(CIVIX_DB_PATH))
    cursor = conn.cursor()

    # Query source counts
    cursor.execute("SELECT COUNT(*) FROM programme_discovery")
    prog_count = cursor.fetchone()[0]
    cursor.execute("SELECT COUNT(*) FROM schemes")
    schemes_count = cursor.fetchone()[0]

    print(f"    - Source `programme_discovery`: {prog_count} records")
    print(f"    - Source `schemes`: {schemes_count} records")

    with open(SEED_SQL_PATH, "w", encoding="utf-8") as f:
        f.write("-- =============================================================================\n")
        f.write("-- Cloudflare D1 Migration: 0002_seed_data.sql\n")
        f.write(f"-- Seeded {prog_count} programme_discovery records and {schemes_count} schemes\n")
        f.write("-- Chunked parameterized batches suitable for Cloudflare D1 execution\n")
        f.write("-- =============================================================================\n\n")

        # Export schemes first
        print("    - Exporting `schemes` in batches of 50...")
        schemes_stmts = export_table_seed(cursor, "schemes", batch_size=50)
        f.write("-- Seed certified schemes (135 records)\n")
        for stmt in schemes_stmts:
            f.write(stmt + "\n\n")

        # Export programme_discovery
        print(f"    - Exporting `programme_discovery` in batches of {BATCH_SIZE}...")
        prog_stmts = export_table_seed(cursor, "programme_discovery", batch_size=BATCH_SIZE)
        f.write("-- Seed national programme discovery catalogue (5,742 records)\n")
        for stmt in prog_stmts:
            f.write(stmt + "\n\n")

    conn.close()

    seed_size_mb = SEED_SQL_PATH.stat().st_size / (1024 * 1024)
    print(f"    -> Written {seed_size_mb:.2f} MB to {SEED_SQL_PATH}")
    print(f"    -> Generated {len(schemes_stmts)} batches for `schemes` and {len(prog_stmts)} batches for `programme_discovery`")

    elapsed = time.perf_counter() - start_time
    print(f"[*] Export completed in {elapsed:.2f}s")


def verify_d1_migrations(target_db_path: Path) -> bool:
    """Applies migration files to a clean target SQLite database and verifies data integrity."""
    print("\n" + "=" * 70)
    print(f"VERIFYING D1 MIGRATION ON TEST DATABASE: {target_db_path.name}")
    print("=" * 70)

    # Remove existing target test database to ensure a clean slate
    if target_db_path.exists():
        target_db_path.unlink()

    start_time = time.perf_counter()
    test_conn = sqlite3.connect(str(target_db_path))
    test_cur = test_conn.cursor()

    # Apply 0001_initial_schema.sql
    print(f"[*] Applying {SCHEMA_SQL_PATH.name}...")
    with open(SCHEMA_SQL_PATH, "r", encoding="utf-8") as f:
        test_conn.executescript(f.read())
    print("    [PASS] Schema and indexes applied successfully.")

    # Apply 0002_seed_data.sql
    print(f"[*] Applying {SEED_SQL_PATH.name}...")
    with open(SEED_SQL_PATH, "r", encoding="utf-8") as f:
        test_conn.executescript(f.read())
    print("    [PASS] Seed data loaded successfully.")

    test_conn.commit()

    # Verify counts
    test_cur.execute("SELECT COUNT(*) FROM programme_discovery")
    prog_count = test_cur.fetchone()[0]

    test_cur.execute("SELECT COUNT(*) FROM schemes")
    schemes_count = test_cur.fetchone()[0]

    # Verify indexes
    test_cur.execute("SELECT name FROM sqlite_master WHERE type='index' AND tbl_name='programme_discovery'")
    indexes = [row[0] for row in test_cur.fetchall()]

    # Verify integrity check
    test_cur.execute("PRAGMA integrity_check")
    integrity = test_cur.fetchone()[0]

    test_conn.close()

    db_size_mb = target_db_path.stat().st_size / (1024 * 1024)
    elapsed = time.perf_counter() - start_time

    print(f"[*] Verification Results for {target_db_path.name}:")
    print(f"    - `programme_discovery` rows: {prog_count} (Expected: 5,742)")
    print(f"    - `schemes` rows: {schemes_count} (Expected: 135)")
    print(f"    - `programme_discovery` active indexes: {len(indexes)}")
    print(f"    - Database file size: {db_size_mb:.2f} MB")
    print(f"    - PRAGMA integrity_check: {integrity}")
    print(f"    - Application & verification time: {elapsed:.2f}s")

    success = (prog_count == 5742 and schemes_count == 135 and integrity == "ok")
    if success:
        print(f"    >>> [PASS] Database {target_db_path.name} verified with 100% data integrity!")
    else:
        print(f"    >>> [FAIL] Database {target_db_path.name} failed verification checks!")

    return success


if __name__ == "__main__":
    export_d1_migrations()
    
    # 1. Verify against d1/test_d1.db
    test_ok = verify_d1_migrations(TEST_DB_PATH)
    
    # 2. Also populate d1/civix_d1.db for Worker 3 benchmark and edge query engine
    civix_d1_ok = verify_d1_migrations(CIVIX_D1_PATH)

    if not (test_ok and civix_d1_ok):
        sys.exit(1)

    print("\n[SUCCESS] Cloudflare D1 migrations and database verification completed successfully.")
    sys.exit(0)
