#!/usr/bin/env python3
"""
CIVIXAI — ADVERSARIAL SCHEME DATA QUALITY VALIDATION SUITE
==========================================================
Comprehensive automated data quality test suite for statutory scheme datasets.
Validates both:
  1. data/civix.db (Canonical master SQLite database)
  2. d1/civix_d1.db (Cloudflare D1 edge replica SQLite database)

Enforces 8 P0 Invariants:
  1. Zero HTML entity remnants (&amp;, &quot;, &nbsp;, &#39;, &lt;, &gt;, &#...;)
  2. Zero raw HTML tags (<p>, <br>, <div>, <span>, etc.)
  3. 100% clean JSON decode across all JSON fields (aliases, source_records, lineage)
  4. Zero dummy / placeholder strings ("Lorem ipsum", "test scheme", "dummy", "sample scheme")
  5. 100% presence of mandatory statutory fields (programme_id, canonical_name, category, jurisdiction)
  6. 100% URL-safe slugs conforming to '^[a-z0-9_-]+$'
  7. Zero orphaned rows in relational children (benefits, eligibility_rules, document_requirements)
  8. Minimum dataset volume assertions (>=5,000 programmes, >=100 certified schemes)
"""

import json
import re
import sqlite3
from contextlib import contextmanager
from pathlib import Path
from typing import Dict, List, Set, Tuple

import pytest

# Project root resolution
PROJECT_ROOT = Path(__file__).resolve().parent.parent
CIVIX_DB_PATH = PROJECT_ROOT / "data" / "civix.db"
D1_DB_PATH = PROJECT_ROOT / "d1" / "civix_d1.db"

# Database targets to test
TARGET_DATABASES = [
    pytest.param(CIVIX_DB_PATH, id="canonical_civix_db"),
    pytest.param(D1_DB_PATH, id="cloudflare_d1_edge_db"),
]

HTML_ENTITIES = ["&amp;", "&quot;", "&nbsp;", "&#39;", "&lt;", "&gt;"]
HTML_ENTITY_REGEX = re.compile(r"&(?:amp|quot|nbsp|lt|gt|#39|#\d+|#x[0-9a-fA-F]+);", re.IGNORECASE)
RAW_HTML_TAG_REGEX = re.compile(r"<(?:p|br|div|span|b|i|u|h[1-6]|ul|ol|li|table|tr|td|th|a|strong|em)(?:\s+[^>]*|\s*)>", re.IGNORECASE)
RAW_HTML_CLOSE_TAG_REGEX = re.compile(r"</(?:p|br|div|span|b|i|u|h[1-6]|ul|ol|li|table|tr|td|th|a|strong|em)>", re.IGNORECASE)

DUMMY_PLACEHOLDERS = [
    "lorem ipsum",
    "test scheme",
    "sample scheme",
    "dummy scheme",
    "dummy_scheme",
    "mock scheme",
    "placeholder scheme",
    "test_scheme",
]

SLUG_PATTERN = re.compile(r"^[a-z0-9_-]+$")


@contextmanager
def get_db_connection(db_path: Path):
    """Context manager to connect to a SQLite database in read-only mode and ensure closure."""
    assert db_path.exists(), f"Database file does not exist: {db_path}"
    conn = sqlite3.connect(f"file:{db_path.as_posix()}?mode=ro", uri=True)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
    finally:
        conn.close()


def get_table_columns(conn: sqlite3.Connection, table_name: str) -> Set[str]:
    """Retrieve column names for a given table."""
    cur = conn.cursor()
    cur.execute(f"PRAGMA table_info({table_name})")
    return {row[1] for row in cur.fetchall()}


def get_table_names(conn: sqlite3.Connection) -> Set[str]:
    """Retrieve all user table names in the database."""
    cur = conn.cursor()
    cur.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")
    return {row[0] for row in cur.fetchall()}


# =============================================================================
# 1. DATABASE FILE EXISTENCE & MINIMUM VOLUME
# =============================================================================

@pytest.mark.parametrize("db_path", TARGET_DATABASES)
def test_database_files_exist_and_populated(db_path: Path):
    """Verify that both SQLite databases exist and contain authoritative statutory scheme data."""
    assert db_path.exists(), f"Database file missing: {db_path}"
    assert db_path.stat().st_size > 1024 * 1024, f"Database file suspiciously small (<1MB): {db_path}"

    with get_db_connection(db_path) as conn:
        cur = conn.cursor()
        tables = get_table_names(conn)
        assert "programme_discovery" in tables, f"'programme_discovery' table missing from {db_path.name}"
        assert "schemes" in tables, f"'schemes' table missing from {db_path.name}"

        cur.execute("SELECT COUNT(*) FROM programme_discovery")
        prog_count = cur.fetchone()[0]
        assert prog_count >= 5000, f"Expected >= 5,000 national programmes in {db_path.name}, got {prog_count}"

        cur.execute("SELECT COUNT(*) FROM schemes")
        scheme_count = cur.fetchone()[0]
        assert scheme_count >= 100, f"Expected >= 100 certified schemes in {db_path.name}, got {scheme_count}"


# =============================================================================
# 2. HTML ENTITY REMNANTS AUDIT
# =============================================================================

@pytest.mark.parametrize("db_path", TARGET_DATABASES)
def test_no_html_entity_remnants_in_text_fields(db_path: Path):
    """
    Verify that 0 rows contain HTML entity remnants (&amp;, &quot;, &nbsp;, &#39;, &lt;, &gt;)
    in canonical_name, benefit_summary, or description.
    """
    with get_db_connection(db_path) as conn:
        cur = conn.cursor()
        tables = get_table_names(conn)

        # Audit programme_discovery
        if "programme_discovery" in tables:
            prog_cols = get_table_columns(conn, "programme_discovery")
            target_cols = [c for c in ["canonical_name", "benefit_summary", "description"] if c in prog_cols]

            for col in target_cols:
                # Fast SQL check with LIKE for common entities
                for entity in HTML_ENTITIES:
                    cur.execute(
                        f"SELECT programme_id, {col} FROM programme_discovery WHERE {col} LIKE ?",
                        (f"%{entity}%",)
                    )
                    matches = cur.fetchall()
                    assert len(matches) == 0, (
                        f"Found {len(matches)} rows in programme_discovery.{col} with entity '{entity}' "
                        f"in {db_path.name}. Sample: {[dict(m) for m in matches[:3]]}"
                    )

                # Thorough regex sweep for &#...; numeric and hex entities
                cur.execute(f"SELECT programme_id, {col} FROM programme_discovery WHERE {col} LIKE '%&%'")
                amp_rows = cur.fetchall()
                for row in amp_rows:
                    val = str(row[col])
                    entity_match = HTML_ENTITY_REGEX.search(val)
                    assert entity_match is None, (
                        f"HTML entity '{entity_match.group(0)}' found in programme_discovery.{col} "
                        f"for ID '{row['programme_id']}' in {db_path.name}: {val[:100]}"
                    )

        # Audit schemes table
        if "schemes" in tables:
            cur.execute("SELECT id, canonical_name FROM schemes WHERE canonical_name LIKE '%&%'")
            scheme_rows = cur.fetchall()
            for row in scheme_rows:
                val = str(row["canonical_name"])
                entity_match = HTML_ENTITY_REGEX.search(val)
                assert entity_match is None, (
                    f"HTML entity '{entity_match.group(0)}' found in schemes.canonical_name "
                    f"for scheme '{row['id']}' in {db_path.name}: {val}"
                )

        # Audit scheme_versions table if present
        if "scheme_versions" in tables:
            cur.execute("SELECT id, summary, description FROM scheme_versions WHERE summary LIKE '%&%' OR description LIKE '%&%'")
            ver_rows = cur.fetchall()
            for row in ver_rows:
                for col_name in ["summary", "description"]:
                    val = str(row[col_name] or "")
                    entity_match = HTML_ENTITY_REGEX.search(val)
                    assert entity_match is None, (
                        f"HTML entity found in scheme_versions.{col_name} for version '{row['id']}' in {db_path.name}"
                    )


# =============================================================================
# 3. RAW HTML TAGS AUDIT
# =============================================================================

@pytest.mark.parametrize("db_path", TARGET_DATABASES)
def test_no_raw_html_tags_in_text_fields(db_path: Path):
    """
    Verify that 0 rows contain raw HTML tags (<p>, <br>, <div>, <span>, etc.)
    in canonical_name, benefit_summary, or description.
    """
    with get_db_connection(db_path) as conn:
        cur = conn.cursor()
        tables = get_table_names(conn)

        if "programme_discovery" in tables:
            prog_cols = get_table_columns(conn, "programme_discovery")
            target_cols = [c for c in ["canonical_name", "benefit_summary", "description"] if c in prog_cols]

            for col in target_cols:
                # Query rows containing '<'
                cur.execute(f"SELECT programme_id, {col} FROM programme_discovery WHERE {col} LIKE '%<%'")
                rows = cur.fetchall()
                for row in rows:
                    val = str(row[col])
                    tag_open = RAW_HTML_TAG_REGEX.search(val)
                    tag_close = RAW_HTML_CLOSE_TAG_REGEX.search(val)
                    assert tag_open is None, (
                        f"Raw HTML opening tag '{tag_open.group(0)}' found in programme_discovery.{col} "
                        f"for ID '{row['programme_id']}' in {db_path.name}: {val[:120]}"
                    )
                    assert tag_close is None, (
                        f"Raw HTML closing tag '{tag_close.group(0)}' found in programme_discovery.{col} "
                        f"for ID '{row['programme_id']}' in {db_path.name}: {val[:120]}"
                    )

        if "schemes" in tables:
            cur.execute("SELECT id, canonical_name FROM schemes WHERE canonical_name LIKE '%<%'")
            scheme_rows = cur.fetchall()
            for row in scheme_rows:
                val = str(row["canonical_name"])
                tag_match = RAW_HTML_TAG_REGEX.search(val) or RAW_HTML_CLOSE_TAG_REGEX.search(val)
                assert tag_match is None, (
                    f"Raw HTML tag found in schemes.canonical_name for '{row['id']}': {val}"
                )


# =============================================================================
# 4. JSON FIELDS PARSING AUDIT
# =============================================================================

@pytest.mark.parametrize("db_path", TARGET_DATABASES)
def test_all_json_fields_parse_cleanly(db_path: Path):
    """
    Verify that all JSON fields (aliases, source_records, lineage) parse cleanly
    with json.loads without raising json.JSONDecodeError.
    """
    with get_db_connection(db_path) as conn:
        cur = conn.cursor()
        tables = get_table_names(conn)

        if "programme_discovery" in tables:
            prog_cols = get_table_columns(conn, "programme_discovery")
            json_cols = [c for c in ["aliases", "source_records", "lineage", "tags"] if c in prog_cols]

            for col in json_cols:
                cur.execute(f"SELECT programme_id, {col} FROM programme_discovery WHERE {col} IS NOT NULL AND {col} != ''")
                rows = cur.fetchall()
                assert len(rows) > 0, f"Expected non-empty JSON column {col} in {db_path.name}"

                decode_failures = []
                for row in rows:
                    raw_val = row[col]
                    try:
                        parsed = json.loads(raw_val)
                        assert isinstance(parsed, (list, dict)), f"Parsed JSON in {col} is not list or dict: {type(parsed)}"
                    except (json.JSONDecodeError, AssertionError) as err:
                        decode_failures.append((row["programme_id"], str(err), raw_val[:80]))

                assert len(decode_failures) == 0, (
                    f"Found {len(decode_failures)} JSON parse failures in {col} ({db_path.name}): "
                    f"{decode_failures[:3]}"
                )


# =============================================================================
# 5. ZERO DUMMY / PLACEHOLDER STRINGS AUDIT
# =============================================================================

@pytest.mark.parametrize("db_path", TARGET_DATABASES)
def test_zero_dummy_or_placeholder_strings(db_path: Path):
    """
    Verify that 0 rows contain dummy / placeholder strings like
    "Lorem ipsum", "test scheme", "dummy", "sample scheme".
    """
    with get_db_connection(db_path) as conn:
        cur = conn.cursor()
        tables = get_table_names(conn)

        if "programme_discovery" in tables:
            prog_cols = get_table_columns(conn, "programme_discovery")
            check_cols = [c for c in ["canonical_name", "benefit_summary", "description"] if c in prog_cols]

            for ph in DUMMY_PLACEHOLDERS:
                for col in check_cols:
                    cur.execute(
                        f"SELECT programme_id, canonical_name FROM programme_discovery WHERE LOWER({col}) LIKE ?",
                        (f"%{ph}%",)
                    )
                    matches = cur.fetchall()
                    assert len(matches) == 0, (
                        f"Dummy string '{ph}' found in programme_discovery.{col} ({len(matches)} rows) "
                        f"in {db_path.name}. Sample IDs: {[m['programme_id'] for m in matches[:3]]}"
                    )

        if "schemes" in tables:
            for ph in DUMMY_PLACEHOLDERS:
                cur.execute(
                    "SELECT id, canonical_name FROM schemes WHERE LOWER(canonical_name) LIKE ? OR LOWER(id) LIKE ?",
                    (f"%{ph}%", f"%{ph}%")
                )
                matches = cur.fetchall()
                assert len(matches) == 0, (
                    f"Dummy string '{ph}' found in schemes table in {db_path.name}: "
                    f"{[dict(m) for m in matches]}"
                )


# =============================================================================
# 6. NON-EMPTY STATUTORY FIELDS AUDIT
# =============================================================================

@pytest.mark.parametrize("db_path", TARGET_DATABASES)
def test_statutory_required_fields_non_empty(db_path: Path):
    """
    Verify that 100% of rows have non-empty programme_id, canonical_name, category,
    and jurisdiction in programme_discovery, and non-empty id and canonical_name in schemes.
    """
    with get_db_connection(db_path) as conn:
        cur = conn.cursor()
        tables = get_table_names(conn)

        if "programme_discovery" in tables:
            cur.execute("""
                SELECT COUNT(*) FROM programme_discovery
                WHERE programme_id IS NULL OR TRIM(programme_id) = ''
                   OR canonical_name IS NULL OR TRIM(canonical_name) = ''
                   OR category IS NULL OR TRIM(category) = ''
                   OR jurisdiction IS NULL OR TRIM(jurisdiction) = ''
            """)
            invalid_count = cur.fetchone()[0]
            assert invalid_count == 0, (
                f"Found {invalid_count} rows in programme_discovery with missing/empty "
                f"mandatory fields (programme_id, canonical_name, category, jurisdiction) in {db_path.name}"
            )

        if "schemes" in tables:
            cur.execute("""
                SELECT COUNT(*) FROM schemes
                WHERE id IS NULL OR TRIM(id) = ''
                   OR canonical_name IS NULL OR TRIM(canonical_name) = ''
            """)
            invalid_schemes = cur.fetchone()[0]
            assert invalid_schemes == 0, (
                f"Found {invalid_schemes} rows in schemes with missing/empty id or canonical_name in {db_path.name}"
            )


# =============================================================================
# 7. URL-SAFE SLUG VALIDATION
# =============================================================================

@pytest.mark.parametrize("db_path", TARGET_DATABASES)
def test_all_slugs_are_url_safe(db_path: Path):
    """
    Verify that 100% of programme_id slugs and scheme IDs match '^[a-z0-9_-]+$',
    ensuring URL safety and zero unencoded whitespace or special characters.
    """
    with get_db_connection(db_path) as conn:
        cur = conn.cursor()
        tables = get_table_names(conn)

        if "programme_discovery" in tables:
            cur.execute("SELECT programme_id FROM programme_discovery")
            bad_slugs = []
            for row in cur.fetchall():
                pid = row["programme_id"]
                if not SLUG_PATTERN.match(pid):
                    bad_slugs.append(pid)

            assert len(bad_slugs) == 0, (
                f"Found {len(bad_slugs)} invalid non-URL-safe slugs in programme_discovery ({db_path.name}): "
                f"{bad_slugs[:5]}"
            )

        if "schemes" in tables:
            cur.execute("SELECT id FROM schemes")
            bad_scheme_ids = []
            for row in cur.fetchall():
                sid = row["id"]
                if not SLUG_PATTERN.match(sid):
                    bad_scheme_ids.append(sid)

            assert len(bad_scheme_ids) == 0, (
                f"Found {len(bad_scheme_ids)} invalid non-URL-safe IDs in schemes ({db_path.name}): "
                f"{bad_scheme_ids[:5]}"
            )


# =============================================================================
# 8. RELATIONAL INTEGRITY & ZERO ORPHANED ROWS
# =============================================================================

@pytest.mark.parametrize("db_path", TARGET_DATABASES)
def test_relational_integrity_zero_orphaned_rows(db_path: Path):
    """
    Verify relational integrity:
    - 0 orphaned rows in benefits (must point to valid scheme_versions or schemes)
    - 0 orphaned rows in eligibility_rules (must point to valid scheme_versions or schemes)
    - 0 orphaned rows in document_requirements (must point to valid scheme_versions or schemes)
    - 0 orphaned rows in scheme_versions (must point to valid schemes)
    """
    with get_db_connection(db_path) as conn:
        cur = conn.cursor()
        tables = get_table_names(conn)

        # 1. Scheme versions -> Schemes integrity
        if "scheme_versions" in tables and "schemes" in tables:
            cur.execute("""
                SELECT COUNT(*) FROM scheme_versions
                WHERE scheme_id NOT IN (SELECT id FROM schemes)
            """)
            orphaned_versions = cur.fetchone()[0]
            assert orphaned_versions == 0, (
                f"Found {orphaned_versions} orphaned rows in scheme_versions referencing non-existent schemes in {db_path.name}"
            )

        # 2. Child tables integrity (benefits, eligibility_rules, document_requirements)
        parent_table = "scheme_versions" if "scheme_versions" in tables else "schemes"
        parent_pk = "id"

        child_specs = [
            ("benefits", "scheme_version_id"),
            ("eligibility_rules", "scheme_version_id"),
            ("document_requirements", "scheme_version_id"),
        ]

        for child_table, fk_col in child_specs:
            if child_table in tables:
                child_cols = get_table_columns(conn, child_table)
                if fk_col in child_cols:
                    if parent_table in tables:
                        cur.execute(f"""
                            SELECT COUNT(*) FROM {child_table}
                            WHERE {fk_col} NOT IN (SELECT {parent_pk} FROM {parent_table})
                        """)
                        orphans = cur.fetchone()[0]
                        assert orphans == 0, (
                            f"Found {orphans} orphaned rows in {child_table}.{fk_col} "
                            f"not present in {parent_table}.{parent_pk} ({db_path.name})"
                        )
                    else:
                        # If parent table is not present in D1, assert child table is empty
                        cur.execute(f"SELECT COUNT(*) FROM {child_table}")
                        count = cur.fetchone()[0]
                        assert count == 0, (
                            f"Found {count} rows in {child_table} with no parent table '{parent_table}' in {db_path.name}"
                        )
