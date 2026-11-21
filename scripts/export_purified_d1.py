#!/usr/bin/env python3
"""
CIVIXAI — CLOUDFLARE D1 PURIFIED EXPORTER & MIGRATION GENERATOR
==============================================================
Exports purified SQLite database `data/civix.db` to Cloudflare D1 migration files:
1. `d1/migrations/0001_initial_schema.sql`
   - Complete schema DDL with canonical_schemes, programme_discovery,
     schemes, scheme_versions, benefits, document_requirements,
     eligibility_rules, rag_chunks, and high-speed covering indexes.
   - Core Domain Views:
     * `citizen_welfare_catalog` (Citizen-facing welfare schemes only)
     * `employer_programmes_catalog` (MSME / Employer subsidies)
     * `institutional_grants_catalog` (Institutional / University grants)
2. `d1/migrations/0002_seed_data.sql`
   - Chunked SQL INSERT statements adhering strictly to Cloudflare D1
     limits (< 85 KB per statement, chunked row batches).
3. Target Verifications:
   - Applies migrations to `d1/test_d1.db` and validates 0 FK violations,
     integrity check ok, and expected catalog counts.
   - Syncs verified schema and seed to `d1/civix_d1.db`.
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

# Strict safety limits for Cloudflare D1 (<85 KB per statement)
MAX_STATEMENT_BYTES = 80 * 1024  # 80 KB limit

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


def export_table_seed(cursor: sqlite3.Cursor, table_name: str, batch_size: int = 50, max_stmt_bytes: int = MAX_STATEMENT_BYTES) -> List[str]:
    """Exports all rows of a table into parameterized INSERT statements respecting Cloudflare D1 limits."""
    cursor.execute(f"PRAGMA table_info({table_name});")
    col_info = cursor.fetchall()
    col_names = [col[1] for col in col_info]
    cols_joined = ", ".join(f'"{col}"' for col in col_names)

    cursor.execute(f"SELECT {cols_joined} FROM {table_name};")
    all_rows = cursor.fetchall()

    if not all_rows:
        return []

    statements: List[str] = []
    current_batch: List[str] = []
    current_batch_size = 0

    base_sql_prefix = f'INSERT OR REPLACE INTO "{table_name}" ({cols_joined}) VALUES\n'
    base_prefix_len = len(base_sql_prefix.encode("utf-8"))

    for row in all_rows:
        row_str = "    (" + ", ".join(sql_quote(val) for val in row) + ")"
        row_bytes_len = len(row_str.encode("utf-8")) + 2  # +2 for ",\n" or ";\n"

        # Check if adding this row would exceed max statement length or max batch size
        projected_size = base_prefix_len + current_batch_size + row_bytes_len
        if (len(current_batch) >= batch_size or projected_size >= max_stmt_bytes) and current_batch:
            stmt = base_sql_prefix + ",\n".join(current_batch) + ";"
            statements.append(stmt)
            current_batch = []
            current_batch_size = 0

        current_batch.append(row_str)
        current_batch_size += row_bytes_len

    if current_batch:
        stmt = base_sql_prefix + ",\n".join(current_batch) + ";"
        statements.append(stmt)

    return statements


def export_purified_d1_migrations():
    start_time = time.perf_counter()
    print("=" * 80)
    print("CIVIXAI — EXPORTING PURIFIED CLOUDFLARE D1 MIGRATION & SEED")
    print("=" * 80)

    MIGRATIONS_DIR.mkdir(parents=True, exist_ok=True)
    D1_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Verify schema file exists and contains views
    print(f"[*] Checking schema definition: {SCHEMA_SQL_PATH.name}...")
    if not SCHEMA_SQL_PATH.exists():
        raise FileNotFoundError(f"Missing schema file: {SCHEMA_SQL_PATH}")
    
    with open(SCHEMA_SQL_PATH, "r", encoding="utf-8") as f:
        schema_content = f.read()
    
    assert "citizen_welfare_catalog" in schema_content, "Missing citizen_welfare_catalog view in schema!"
    assert "employer_programmes_catalog" in schema_content, "Missing employer_programmes_catalog view in schema!"
    assert "institutional_grants_catalog" in schema_content, "Missing institutional_grants_catalog view in schema!"

    schema_size_kb = SCHEMA_SQL_PATH.stat().st_size / 1024
    print(f"    -> Schema verified ({schema_size_kb:.2f} KB, includes all 3 domain catalog views)")

    # 2. Export 0002_seed_data.sql from data/civix.db
    print(f"[*] Generating {SEED_SQL_PATH.name} from {CIVIX_DB_PATH.name}...")
    conn = sqlite3.connect(str(CIVIX_DB_PATH))
    cursor = conn.cursor()

    all_statements: List[Tuple[str, List[str]]] = []
    total_exported_rows = 0

    with open(SEED_SQL_PATH, "w", encoding="utf-8") as f:
        f.write("-- =============================================================================\n")
        f.write("-- Cloudflare D1 Migration: 0002_seed_data.sql\n")
        f.write("-- Complete CivixAI Purified Sovereign Dataset\n")
        f.write("-- Enforces strict statement limit (<85 KB) for Cloudflare D1 import\n")
        f.write("-- =============================================================================\n\n")

        for table_name, batch_size in TABLES_TO_EXPORT:
            cursor.execute(f"SELECT COUNT(*) FROM {table_name};")
            row_count = cursor.fetchone()[0]
            print(f"    - Exporting `{table_name}`: {row_count:,} records (batch size: {batch_size})...")

            stmts = export_table_seed(cursor, table_name, batch_size=batch_size, max_stmt_bytes=MAX_STATEMENT_BYTES)

            for idx, stmt in enumerate(stmts):
                stmt_len = len(stmt.encode("utf-8"))
                if stmt_len >= 85 * 1024:
                    raise ValueError(f"Statement {idx} for table {table_name} exceeds 85 KB: {stmt_len} bytes!")

            f.write(f"-- -----------------------------------------------------------------------------\n")
            f.write(f"-- Table: {table_name} ({row_count:,} rows, {len(stmts)} statements)\n")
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
        print(f"       * {tbl}: {len(stmts)} chunked statements (<85 KB)")

    elapsed = time.perf_counter() - start_time
    print(f"[*] Seed generation completed in {elapsed:.2f}s")


def verify_d1_database(target_db_path: Path) -> bool:
    """Applies migration files to target database and asserts data integrity and catalog views."""
    print("\n" + "=" * 80)
    print(f"VERIFYING PURIFIED D1 MIGRATION: {target_db_path.name}")
    print("=" * 80)

    if target_db_path.exists():
        try:
            target_db_path.unlink()
        except Exception as e:
            print(f"    [WARNING] Could not unlink {target_db_path}: {e}")

    start_time = time.perf_counter()
    conn = sqlite3.connect(str(target_db_path))
    conn.execute("PRAGMA foreign_keys = ON;")
    cur = conn.cursor()

    # Apply 0001_initial_schema.sql
    print(f"[*] Applying {SCHEMA_SQL_PATH.name}...")
    with open(SCHEMA_SQL_PATH, "r", encoding="utf-8") as f:
        conn.executescript(f.read())
    print("    [PASS] Schema and catalog views applied.")

    # Apply 0002_seed_data.sql
    print(f"[*] Applying {SEED_SQL_PATH.name}...")
    with open(SEED_SQL_PATH, "r", encoding="utf-8") as f:
        conn.executescript(f.read())
    print("    [PASS] Seed data loaded.")

    conn.commit()

    # Verify table row counts
    print("[*] Table Row Counts:")
    counts = {}
    for table_name, _ in TABLES_TO_EXPORT:
        cur.execute(f"SELECT COUNT(*) FROM {table_name}")
        cnt = cur.fetchone()[0]
        counts[table_name] = cnt
        print(f"    - `{table_name}`: {cnt:,} rows")

    # Verify Views
    print("[*] Catalog Views Row Counts:")
    cur.execute("SELECT COUNT(*) FROM citizen_welfare_catalog;")
    welfare_cnt = cur.fetchone()[0]
    print(f"    - `citizen_welfare_catalog`: {welfare_cnt:,} rows")

    cur.execute("SELECT COUNT(*) FROM employer_programmes_catalog;")
    employer_cnt = cur.fetchone()[0]
    print(f"    - `employer_programmes_catalog`: {employer_cnt:,} rows")

    cur.execute("SELECT COUNT(*) FROM institutional_grants_catalog;")
    inst_cnt = cur.fetchone()[0]
    print(f"    - `institutional_grants_catalog`: {inst_cnt:,} rows")

    # Foreign key check
    cur.execute("PRAGMA foreign_key_check;")
    fk_violations = cur.fetchall()
    print(f"    - Foreign key violations: {len(fk_violations)}")
    assert len(fk_violations) == 0, f"FK violations: {fk_violations}"

    # Integrity check
    cur.execute("PRAGMA integrity_check;")
    integrity = cur.fetchone()[0]
    print(f"    - PRAGMA integrity_check: {integrity}")
    assert integrity == "ok", f"Integrity check failed: {integrity}"

    conn.close()

    db_size_mb = target_db_path.stat().st_size / (1024 * 1024)
    elapsed = time.perf_counter() - start_time
    print(f"    - Database size: {db_size_mb:.2f} MB")
    print(f"    - Verification time: {elapsed:.2f}s")

    success = (
        counts.get("programme_discovery", 0) == 5742
        and counts.get("schemes", 0) == 135
        and counts.get("scheme_versions", 0) == 178
        and counts.get("eligibility_rules", 0) == 447
        and counts.get("benefits", 0) == 161
        and counts.get("document_requirements", 0) == 492
        and counts.get("canonical_schemes", 0) == 5251
        and counts.get("rag_chunks", 0) == 1278
        and welfare_cnt == 5046
        and employer_cnt == 315
        and inst_cnt == 256
        and len(fk_violations) == 0
        and integrity == "ok"
    )

    if success:
        print(f"    >>> [PASS] {target_db_path.name} verified with 100% integrity!")
    else:
        print(f"    >>> [FAIL] {target_db_path.name} failed verification!")

    return success


if __name__ == "__main__":
    export_purified_d1_migrations()

    # Verify against d1/test_d1.db
    test_ok = verify_d1_database(TEST_DB_PATH)

    # Sync to d1/civix_d1.db
    civix_d1_ok = verify_d1_database(CIVIX_D1_PATH)

    if not (test_ok and civix_d1_ok):
        print("\n[FAIL] D1 database verification checks failed.")
        sys.exit(1)

    print("\n[SUCCESS] Purified Cloudflare D1 migrations and database sync completed successfully.")
    sys.exit(0)
