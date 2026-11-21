#!/usr/bin/env python3
"""
CIVIXAI — CLOUDFLARE D1 MIGRATION & COMPLETE SEED EXPORTER
==========================================================
Exports SQLite database `data/civix.db` to Cloudflare D1 migration files:
1. `d1/migrations/0001_initial_schema.sql`
   - Canonical schemes layer (`canonical_schemes`)
   - Programme discovery layer (`programme_discovery`) with classification columns:
     `classification_type`, `is_welfare_scheme`, `is_commercial`, `is_administrative_service`,
     `canonical_scheme_id`, `description_status`, `pipeline_status_text`, `provisional_summary`.
   - Core certified schemes (`schemes`), versions (`scheme_versions`), benefits (`benefits`),
     document requirements (`document_requirements`), eligibility rules (`eligibility_rules`),
     and knowledge retrieval chunks (`rag_chunks`).
   - Comprehensive high-speed covering indexes for sub-20ms edge queries.
2. `d1/migrations/0002_seed_data.sql`
   - Complete production entities in strict foreign-key dependency order:
     1. `canonical_schemes`
     2. `programme_discovery` (5,742 records)
     3. `schemes` (135 records)
     4. `scheme_versions` (178 records)
     5. `benefits` (161 records)
     6. `document_requirements` (492 records)
     7. `eligibility_rules` (447 records)
   - Cloudflare D1 Constraints Enforced:
     - Strict maximum statement length < 85 KB (well below Cloudflare D1's 100 KB limit).
     - Chunked parameter batches (25-50 rows per INSERT).
     - Full literal escaping for single quotes and binary/JSON literals.
3. Verification & Validation:
   - Validates generated migrations against clean test SQLite database (`d1/test_d1.db`)
     and serverless edge database (`d1/civix_d1.db`).
   - Asserts exact row counts, 0 foreign key violations, and integrity check.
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

# Strict safety limits for Cloudflare D1
MAX_STATEMENT_BYTES = 80 * 1024  # 80 KB limit (Cloudflare hard max is 100 KB)

# Tables to export in strict foreign-key dependency order
TABLES_TO_EXPORT: List[Tuple[str, int]] = [
    ("canonical_schemes", 50),
    ("programme_discovery", 25),
    ("schemes", 50),
    ("scheme_versions", 25),
    ("benefits", 50),
    ("document_requirements", 50),
    ("eligibility_rules", 50),
    ("rag_chunks", 25),
]


def sql_quote(val: Any) -> str:
    """Format a Python value as a valid SQLite / D1 SQL literal."""
    if val is None:
        return "NULL"
    if isinstance(val, bool):
        return "1" if val else "0"
    if isinstance(val, (int, float)):
        return str(val)
    if isinstance(val, bytes):
        try:
            val_str = val.decode("utf-8")
            escaped = val_str.replace("'", "''")
            return f"'{escaped}'"
        except UnicodeDecodeError:
            return f"X'{val.hex()}'"
    val_str = str(val).replace("\x00", "")
    escaped = val_str.replace("'", "''")
    return f"'{escaped}'"


def generate_schema_sql() -> str:
    """Generates the DDL for tables and covering indexes."""
    if SCHEMA_SQL_PATH.exists():
        with open(SCHEMA_SQL_PATH, "r", encoding="utf-8") as f:
            return f.read()

    # Fallback to standard canonical schema
    return """-- =============================================================================
-- Cloudflare D1 Migration: 0001_initial_schema.sql
-- Native edge serverless database schema for CivixAI
-- Generated for Cloudflare D1 (SQLite compatible)
-- =============================================================================

-- 1. Canonical Schemes Registry Layer (Core concept clusters)
CREATE TABLE IF NOT EXISTS canonical_schemes (
    canonical_id TEXT PRIMARY KEY,
    canonical_name TEXT NOT NULL,
    category TEXT,
    central_or_state TEXT,
    authority TEXT,
    source_record_count INTEGER DEFAULT 1,
    primary_source_url TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    jurisdiction TEXT,
    is_welfare_scheme INTEGER DEFAULT 1,
    classification_type TEXT DEFAULT 'CITIZEN_WELFARE'
);

-- 2. National Programme Discovery Layer (5,742 statutory schemes)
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
    applicability TEXT,
    classification_type TEXT,
    is_welfare_scheme INTEGER DEFAULT 1,
    is_commercial INTEGER DEFAULT 0,
    is_administrative_service INTEGER DEFAULT 0,
    canonical_scheme_id TEXT REFERENCES canonical_schemes(canonical_id),
    description_status TEXT,
    pipeline_status_text TEXT,
    provisional_summary TEXT,
    source_verification_status TEXT DEFAULT 'VERIFIED_GOVERNMENT_SCHEME'
);

-- 3. Certified Core Schemes Layer (135 schemes)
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

-- 4. Scheme Versions Layer (178 versions)
CREATE TABLE IF NOT EXISTS scheme_versions (
    id TEXT PRIMARY KEY NOT NULL,
    scheme_id TEXT NOT NULL REFERENCES schemes(id),
    version_number INTEGER DEFAULT 1,
    effective_from TEXT,
    effective_to TEXT,
    published_at TEXT,
    verified_at TEXT,
    status TEXT,
    summary TEXT,
    description TEXT,
    application_url TEXT,
    source_url TEXT,
    source_hash TEXT,
    processing_time TEXT,
    verification_status TEXT DEFAULT 'imported_unverified',
    review_notes TEXT,
    reviewed_by TEXT,
    applicant_type TEXT DEFAULT 'individual',
    beneficiary_type TEXT DEFAULT 'individual',
    audience_type TEXT DEFAULT 'DIRECT_CITIZEN_BENEFIT',
    semantic_review_status TEXT DEFAULT 'not_reviewed',
    currentness_status TEXT DEFAULT 'unknown',
    completeness_status TEXT DEFAULT 'incomplete',
    allow_institutional INTEGER DEFAULT 0
);

-- 5. Scheme Benefits Specifications (161 benefits)
CREATE TABLE IF NOT EXISTS benefits (
    id TEXT PRIMARY KEY NOT NULL,
    scheme_version_id TEXT NOT NULL REFERENCES scheme_versions(id),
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

-- 6. Document Requirements (492 document requirements)
CREATE TABLE IF NOT EXISTS document_requirements (
    id TEXT PRIMARY KEY NOT NULL,
    scheme_version_id TEXT NOT NULL REFERENCES scheme_versions(id),
    document_type TEXT NOT NULL,
    is_mandatory INTEGER DEFAULT 1,
    conditional_rule TEXT,
    alternatives TEXT,
    source_evidence_id TEXT,
    verification_status TEXT DEFAULT 'imported_unverified',
    requirement_stage TEXT DEFAULT 'application_stage',
    requirement_category TEXT DEFAULT 'mandatory'
);

-- 7. Deterministic Eligibility AST Rules (447 eligibility rules)
CREATE TABLE IF NOT EXISTS eligibility_rules (
    id TEXT PRIMARY KEY NOT NULL,
    scheme_version_id TEXT NOT NULL REFERENCES scheme_versions(id),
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

-- 8. Knowledge Retrieval & RAG Corpus Chunks
CREATE TABLE IF NOT EXISTS rag_chunks (
    id TEXT PRIMARY KEY NOT NULL,
    document_id TEXT NOT NULL,
    scheme_id TEXT NOT NULL REFERENCES schemes(id),
    scheme_version_id TEXT NOT NULL REFERENCES scheme_versions(id),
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

-- Indexes on canonical_schemes
CREATE INDEX IF NOT EXISTS idx_canonical_schemes_category ON canonical_schemes (category);
CREATE INDEX IF NOT EXISTS idx_canonical_schemes_name ON canonical_schemes (canonical_name);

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
CREATE INDEX IF NOT EXISTS ix_prog_disc_canonical_scheme_id ON programme_discovery (canonical_scheme_id);

-- Multi-column composite covering indexes for high-concurrency faceted edge queries
CREATE INDEX IF NOT EXISTS ix_prog_disc_state_category ON programme_discovery (state_or_ut, category);
CREATE INDEX IF NOT EXISTS ix_prog_disc_type_jurisdiction ON programme_discovery (programme_type, jurisdiction);
CREATE INDEX IF NOT EXISTS ix_prog_disc_jurisdiction_state ON programme_discovery (jurisdiction, state_or_ut);
CREATE INDEX IF NOT EXISTS ix_prog_disc_ministry_state ON programme_discovery (ministry, state_or_ut);
CREATE INDEX IF NOT EXISTS ix_prog_disc_cat_elig ON programme_discovery (category, eligibility_available);
CREATE INDEX IF NOT EXISTS ix_prog_disc_covering_filter ON programme_discovery (programme_id, canonical_name, ministry, state_or_ut, category, jurisdiction);
CREATE INDEX IF NOT EXISTS ix_prog_disc_welfare_category ON programme_discovery (is_welfare_scheme, category);
CREATE INDEX IF NOT EXISTS ix_prog_disc_welfare_state ON programme_discovery (is_welfare_scheme, state_or_ut);

-- Indexes on certified schemes
CREATE INDEX IF NOT EXISTS ix_schemes_canonical_name ON schemes (canonical_name);
CREATE INDEX IF NOT EXISTS ix_schemes_category_id ON schemes (category_id);
CREATE INDEX IF NOT EXISTS ix_schemes_authority_id ON schemes (authority_id);
CREATE INDEX IF NOT EXISTS ix_schemes_status ON schemes (status, is_active);
CREATE INDEX IF NOT EXISTS ix_schemes_lifecycle_active ON schemes (lifecycle_status);
CREATE INDEX IF NOT EXISTS ix_schemes_audience_type ON schemes (audience_type);

-- Indexes on scheme_versions
CREATE INDEX IF NOT EXISTS ix_scheme_versions_scheme_id ON scheme_versions (scheme_id);
CREATE INDEX IF NOT EXISTS ix_scheme_versions_status ON scheme_versions (status);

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
CREATE INDEX IF NOT EXISTS ix_prog_disc_source_verif ON programme_discovery (source_verification_status);

-- Views
CREATE VIEW IF NOT EXISTS citizen_welfare_catalog AS
SELECT 
    programme_id, canonical_name, aliases, authority, ministry, department, jurisdiction, state_or_ut,
    programme_type, category, beneficiary_type, description, benefit_summary, application_route, official_url,
    currentness, source_status, eligibility_available, governance_status, is_certified, canonical_scheme_id,
    description_status, classification_type, is_welfare_scheme, is_commercial, is_administrative_service,
    source_verification_status
FROM programme_discovery
WHERE is_welfare_scheme = 1
  AND classification_type = 'CITIZEN_WELFARE'
  AND source_verification_status = 'VERIFIED_GOVERNMENT_SCHEME';

CREATE VIEW IF NOT EXISTS schemes_awaiting_verification AS
SELECT 
    programme_id, canonical_name, aliases, authority, ministry, department, jurisdiction, state_or_ut,
    programme_type, category, beneficiary_type, description, benefit_summary, application_route, official_url,
    currentness, source_status, eligibility_available, governance_status, is_certified, canonical_scheme_id,
    description_status, classification_type, is_welfare_scheme, is_commercial, is_administrative_service,
    source_verification_status
FROM programme_discovery
WHERE source_verification_status = 'NEEDS_SOURCE_VERIFICATION';

CREATE VIEW IF NOT EXISTS employer_programmes_catalog AS
SELECT 
    programme_id, canonical_name, aliases, authority, ministry, department, jurisdiction, state_or_ut,
    programme_type, category, beneficiary_type, description, benefit_summary, application_route, official_url,
    currentness, source_status, eligibility_available, governance_status, canonical_scheme_id,
    classification_type, eligibility_status, source_verification_status
FROM programme_discovery
WHERE classification_type = 'EMPLOYER_PROGRAMME'
   OR eligibility_status = 'EMPLOYER_ONLY';

CREATE VIEW IF NOT EXISTS institutional_grants_catalog AS
SELECT 
    programme_id, canonical_name, aliases, authority, ministry, department, jurisdiction, state_or_ut,
    programme_type, category, beneficiary_type, description, benefit_summary, application_route, official_url,
    currentness, source_status, eligibility_available, governance_status, canonical_scheme_id,
    classification_type, eligibility_status, source_verification_status
FROM programme_discovery
WHERE classification_type = 'INSTITUTIONAL_GRANT'
   OR eligibility_status = 'INSTITUTIONAL_ONLY';

CREATE VIEW IF NOT EXISTS administrative_services_catalog AS
SELECT 
    programme_id, canonical_name, aliases, authority, ministry, department, jurisdiction, state_or_ut,
    programme_type, category, beneficiary_type, description, benefit_summary, application_route, official_url,
    currentness, source_status, eligibility_available, governance_status, canonical_scheme_id,
    classification_type, eligibility_status, source_verification_status
FROM programme_discovery
WHERE classification_type = 'ADMINISTRATIVE_SERVICE'
   OR is_administrative_service = 1;

CREATE VIEW IF NOT EXISTS commercial_products_catalog AS
SELECT 
    programme_id, canonical_name, aliases, authority, ministry, department, jurisdiction, state_or_ut,
    programme_type, category, beneficiary_type, description, benefit_summary, application_route, official_url,
    currentness, source_status, eligibility_available, governance_status, canonical_scheme_id,
    classification_type, eligibility_status, source_verification_status
FROM programme_discovery
WHERE classification_type = 'COMMERCIAL_PRODUCT'
   OR is_commercial = 1;
"""


def export_table_seed(
    cursor: sqlite3.Cursor,
    table_name: str,
    batch_size: int = 50,
    max_stmt_bytes: int = MAX_STATEMENT_BYTES,
) -> List[str]:
    """Reads all rows from a table and formats them into chunked INSERT OR REPLACE statements bounded by max_stmt_bytes."""
    cursor.execute(f"PRAGMA table_info({table_name})")
    columns = [row[1] for row in cursor.fetchall()]
    col_str = ", ".join(columns)

    cursor.execute(f"SELECT {col_str} FROM {table_name}")
    rows = cursor.fetchall()

    statements = []
    current_chunk = []
    prefix = f"INSERT OR REPLACE INTO {table_name} ({col_str}) VALUES\n"
    suffix = ";"
    current_bytes = len(prefix.encode("utf-8")) + len(suffix.encode("utf-8"))

    for row in rows:
        row_vals = ", ".join(sql_quote(val) for val in row)
        row_str = f"({row_vals})"
        row_bytes = len(row_str.encode("utf-8")) + 2  # comma + newline

        if current_chunk and (len(current_chunk) >= batch_size or (current_bytes + row_bytes) > max_stmt_bytes):
            values_str = ",\n".join(current_chunk)
            stmt = f"{prefix}{values_str}{suffix}"
            statements.append(stmt)
            current_chunk = []
            current_bytes = len(prefix.encode("utf-8")) + len(suffix.encode("utf-8"))

        current_chunk.append(row_str)
        current_bytes += row_bytes

    if current_chunk:
        values_str = ",\n".join(current_chunk)
        stmt = f"{prefix}{values_str}{suffix}"
        statements.append(stmt)

    return statements


def export_d1_migrations() -> None:
    """Exports schema and seed SQL files from data/civix.db."""
    start_time = time.perf_counter()
    print("=" * 75)
    print("CIVIXAI: EXPORTING CLOUDFLARE D1 MIGRATION & COMPLETE SEED DATA")
    print("=" * 75)

    if not CIVIX_DB_PATH.exists():
        print(f"[ERROR] Source database not found at {CIVIX_DB_PATH}")
        sys.exit(1)

    MIGRATIONS_DIR.mkdir(parents=True, exist_ok=True)
    D1_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Export 0001_initial_schema.sql
    print(f"[*] Ensuring {SCHEMA_SQL_PATH.name}...")
    schema_sql = generate_schema_sql()
    with open(SCHEMA_SQL_PATH, "w", encoding="utf-8") as f:
        f.write(schema_sql)
    schema_size_kb = SCHEMA_SQL_PATH.stat().st_size / 1024
    print(f"    -> Written {schema_size_kb:.2f} KB to {SCHEMA_SQL_PATH}")

    # 2. Export 0002_seed_data.sql
    print(f"[*] Generating {SEED_SQL_PATH.name} from {CIVIX_DB_PATH}...")
    conn = sqlite3.connect(str(CIVIX_DB_PATH))
    cursor = conn.cursor()

    # Verify tables present in source database
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
    existing_tables = {row[0] for row in cursor.fetchall()}

    all_statements: List[Tuple[str, List[str]]] = []
    total_exported_rows = 0

    with open(SEED_SQL_PATH, "w", encoding="utf-8") as f:
        f.write("-- =============================================================================\n")
        f.write("-- Cloudflare D1 Migration: 0002_seed_data.sql\n")
        f.write("-- Complete CivixAI Production Dataset (Strict Foreign Key Dependency Order)\n")
        f.write("-- Chunked parameterized batches compliant with Cloudflare D1 statement limits\n")
        f.write("-- =============================================================================\n\n")

        for table_name, batch_size in TABLES_TO_EXPORT:
            if table_name not in existing_tables:
                print(f"    [WARNING] Table `{table_name}` not found in {CIVIX_DB_PATH.name}! Skipping...")
                continue

            cursor.execute(f"SELECT COUNT(*) FROM {table_name};")
            row_count = cursor.fetchone()[0]
            print(f"    - Exporting `{table_name}`: {row_count} records (batch size: {batch_size})...")

            stmts = export_table_seed(cursor, table_name, batch_size=batch_size, max_stmt_bytes=MAX_STATEMENT_BYTES)
            
            # Verify statement length limit strictly
            for idx, stmt in enumerate(stmts):
                stmt_len = len(stmt.encode("utf-8"))
                if stmt_len >= 100 * 1024:
                    raise ValueError(f"Statement {idx} for table {table_name} exceeds 100 KB: {stmt_len} bytes!")

            f.write(f"-- -----------------------------------------------------------------------------\n")
            f.write(f"-- Table: {table_name} ({row_count} rows, {len(stmts)} statements)\n")
            f.write(f"-- -----------------------------------------------------------------------------\n")
            for stmt in stmts:
                f.write(stmt + "\n\n")

            total_exported_rows += row_count
            all_statements.append((table_name, stmts))

    conn.close()

    seed_size_mb = SEED_SQL_PATH.stat().st_size / (1024 * 1024)
    print(f"\n[*] Export summary:")
    print(f"    -> Total rows exported: {total_exported_rows:,}")
    print(f"    -> Total SQL seed size: {seed_size_mb:.2f} MB")
    for tbl, stmts in all_statements:
        print(f"       * {tbl}: {len(stmts)} chunked SQL statements")

    elapsed = time.perf_counter() - start_time
    print(f"[*] Export completed in {elapsed:.2f}s")


def verify_d1_migrations(target_db_path: Path) -> bool:
    """Applies migration files to a clean target SQLite database and verifies data integrity."""
    print("\n" + "=" * 75)
    print(f"VERIFYING D1 MIGRATION ON DATABASE: {target_db_path.name}")
    print("=" * 75)

    # Remove existing target test database to ensure a clean slate
    if target_db_path.exists():
        try:
            target_db_path.unlink()
        except Exception as e:
            print(f"    [WARNING] Could not unlink {target_db_path}: {e}")
            try:
                clean_conn = sqlite3.connect(str(target_db_path))
                clean_cur = clean_conn.cursor()
                clean_cur.execute("PRAGMA foreign_keys = OFF;")
                clean_cur.execute("SELECT name, type FROM sqlite_master WHERE type IN ('table', 'view')")
                for name, t_type in clean_cur.fetchall():
                    if not name.startswith("sqlite_"):
                        clean_cur.execute(f"DROP {t_type.upper()} IF EXISTS {name}")
                clean_conn.commit()
                clean_conn.close()
            except Exception as e_clean:
                print(f"    [WARNING] Could not clean {target_db_path}: {e_clean}")

    start_time = time.perf_counter()
    test_conn = sqlite3.connect(str(target_db_path))
    test_conn.execute("PRAGMA foreign_keys = ON;")
    test_cur = test_conn.cursor()

    # 1. Apply 0001_initial_schema.sql
    print(f"[*] Applying {SCHEMA_SQL_PATH.name}...")
    with open(SCHEMA_SQL_PATH, "r", encoding="utf-8") as f:
        test_conn.executescript(f.read())
    print("    [PASS] Schema and indexes applied successfully.")

    # 2. Apply 0002_seed_data.sql
    print(f"[*] Applying {SEED_SQL_PATH.name}...")
    with open(SEED_SQL_PATH, "r", encoding="utf-8") as f:
        test_conn.executescript(f.read())
    print("    [PASS] Seed data loaded successfully.")

    test_conn.commit()

    # 3. Verify counts for all exported tables
    print("[*] Table Row Counts:")
    counts = {}
    for table_name, _ in TABLES_TO_EXPORT:
        test_cur.execute(f"SELECT COUNT(*) FROM {table_name}")
        cnt = test_cur.fetchone()[0]
        counts[table_name] = cnt
        print(f"    - `{table_name}`: {cnt:,} rows")

    # 3b. Verify counts for all hardened views
    print("[*] Hardened View Row Counts:")
    views_to_check = [
        ("citizen_welfare_catalog", 5046),
        ("schemes_awaiting_verification", 0),
        ("employer_programmes_catalog", 315),
        ("institutional_grants_catalog", 256),
        ("administrative_services_catalog", 23),
        ("commercial_products_catalog", 5),
    ]
    view_counts = {}
    for vname, expected in views_to_check:
        test_cur.execute(f"SELECT COUNT(*) FROM {vname}")
        cnt = test_cur.fetchone()[0]
        view_counts[vname] = cnt
        status = "PASS" if cnt == expected else "FAIL"
        print(f"    - [{status}] `{vname}`: {cnt:,} rows (expected: {expected:,})")

    # 4. Verify indexes
    test_cur.execute("SELECT name FROM sqlite_master WHERE type='index' AND tbl_name='programme_discovery'")
    prog_indexes = [row[0] for row in test_cur.fetchall()]
    print(f"    - `programme_discovery` active indexes: {len(prog_indexes)}")

    # 5. Verify Foreign Key integrity
    test_cur.execute("PRAGMA foreign_key_check;")
    fk_violations = test_cur.fetchall()
    if fk_violations:
        print(f"    [FAIL] Foreign key violations found: {len(fk_violations)}")
        for v in fk_violations[:5]:
            print(f"           Violation: {v}")
    else:
        print("    [PASS] Zero (0) foreign key violations.")

    # 6. Verify integrity check
    test_cur.execute("PRAGMA integrity_check")
    integrity = test_cur.fetchone()[0]
    print(f"    - PRAGMA integrity_check: {integrity}")

    test_conn.close()

    db_size_mb = target_db_path.stat().st_size / (1024 * 1024)
    elapsed = time.perf_counter() - start_time

    print(f"    - Database file size: {db_size_mb:.2f} MB")
    print(f"    - Application & verification time: {elapsed:.2f}s")

    success = (
        counts.get("programme_discovery", 0) == 5742
        and counts.get("schemes", 0) == 135
        and counts.get("scheme_versions", 0) == 178
        and counts.get("eligibility_rules", 0) == 447
        and counts.get("benefits", 0) == 161
        and counts.get("document_requirements", 0) == 492
        and counts.get("canonical_schemes", 0) > 0
        and counts.get("rag_chunks", 0) == 1278
        and view_counts.get("citizen_welfare_catalog", 0) == 5046
        and view_counts.get("schemes_awaiting_verification", -1) == 0
        and view_counts.get("employer_programmes_catalog", 0) == 315
        and view_counts.get("institutional_grants_catalog", 0) == 256
        and view_counts.get("administrative_services_catalog", 0) == 23
        and view_counts.get("commercial_products_catalog", 0) == 5
        and len(fk_violations) == 0
        and integrity == "ok"
    )

    if success:
        print(f"    >>> [PASS] Database {target_db_path.name} verified with 100% data integrity!")
    else:
        print(f"    >>> [FAIL] Database {target_db_path.name} failed verification checks!")

    return success


if __name__ == "__main__":
    export_d1_migrations()

    # 1. Verify against d1/test_d1.db
    test_ok = verify_d1_migrations(TEST_DB_PATH)

    # 2. Also populate d1/civix_d1.db for edge queries and acceptance test suite
    civix_d1_ok = verify_d1_migrations(CIVIX_D1_PATH)

    if not (test_ok and civix_d1_ok):
        print("\n[FAIL] Cloudflare D1 verification checks failed.")
        sys.exit(1)

    print("\n[SUCCESS] Cloudflare D1 migrations and database verification completed successfully.")
    sys.exit(0)
