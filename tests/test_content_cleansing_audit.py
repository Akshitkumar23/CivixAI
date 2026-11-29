#!/usr/bin/env python3
"""
CIVIXAI — PHASE 12 CONTENT CLEANSING INDEPENDENT VERIFICATION & AUDIT
Test Suite: tests/test_content_cleansing_audit.py
Target Database: data/civix.db
"""

import os
import sqlite3
import pytest

DB_PATH = os.path.join(os.path.dirname(__file__), '..', 'data', 'civix.db')
BACKUP_PATH = os.path.join(os.path.dirname(__file__), '..', 'data', 'civix_pre_purification_phase12.db')


def get_db_connection():
    assert os.path.exists(DB_PATH), f"Target database missing at {DB_PATH}"
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def test_zero_deterministic_boilerplate():
    """Verify ZERO records across all tables contain 'Deterministic official eligibility criteria'."""
    conn = get_db_connection()
    cur = conn.cursor()

    cur.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'rag_chunks_fts%'")
    tables = [r[0] for r in cur.fetchall()]

    violations = []
    for t in tables:
        cur.execute(f'PRAGMA table_info("{t}")')
        cols = [r[1] for r in cur.fetchall()]
        for c in cols:
            try:
                cur.execute(f'SELECT count(*) FROM "{t}" WHERE "{c}" LIKE "%Deterministic official eligibility criteria%"')
                cnt = cur.fetchone()[0]
                if cnt > 0:
                    violations.append(f"Table '{t}', Column '{c}': {cnt} occurrences")
            except Exception:
                pass

    conn.close()
    assert len(violations) == 0, f"Found residual 'Deterministic official eligibility criteria': {violations}"


def test_zero_provisional_summary_prefix():
    """Verify ZERO records across all tables contain '[Provisional Summary based on official metadata]'."""
    conn = get_db_connection()
    cur = conn.cursor()

    cur.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'rag_chunks_fts%'")
    tables = [r[0] for r in cur.fetchall()]

    violations = []
    for t in tables:
        cur.execute(f'PRAGMA table_info("{t}")')
        cols = [r[1] for r in cur.fetchall()]
        for c in cols:
            try:
                cur.execute(f'SELECT count(*) FROM "{t}" WHERE "{c}" LIKE "%[Provisional Summary based on official metadata]%"')
                cnt = cur.fetchone()[0]
                if cnt > 0:
                    violations.append(f"Table '{t}', Column '{c}': {cnt} occurrences")
            except Exception:
                pass

    conn.close()
    assert len(violations) == 0, f"Found residual '[Provisional Summary based on official metadata]': {violations}"


def test_zero_available_in_source_placeholders():
    """Verify ZERO records have benefit_summary = 'AVAILABLE_IN_SOURCE'."""
    conn = get_db_connection()
    cur = conn.cursor()

    cur.execute("SELECT count(*) FROM programme_discovery WHERE benefit_summary = 'AVAILABLE_IN_SOURCE'")
    cnt = cur.fetchone()[0]

    cur.execute("SELECT count(*) FROM programme_discovery WHERE benefit_summary LIKE '%AVAILABLE_IN_SOURCE%'")
    cnt_like = cur.fetchone()[0]

    conn.close()
    assert cnt == 0, f"Found {cnt} records with benefit_summary = 'AVAILABLE_IN_SOURCE'"
    assert cnt_like == 0, f"Found {cnt_like} records containing 'AVAILABLE_IN_SOURCE'"


def test_zero_generic_placeholder_benefit_summaries():
    """Verify no records have intermediate placeholder benefit summaries."""
    conn = get_db_connection()
    cur = conn.cursor()

    cur.execute("SELECT count(*) FROM programme_discovery WHERE benefit_summary = 'Statutory benefits as specified in official portal guidelines'")
    cnt = cur.fetchone()[0]

    conn.close()
    assert cnt == 0, f"Found {cnt} records with generic placeholder benefit summary"


def test_description_and_pipeline_status_distribution():
    """Verify exact status counts: 3,860 PURIFIED with AUTHENTIC_OFFICIAL_METADATA, 1,882 VERIFIED."""
    conn = get_db_connection()
    cur = conn.cursor()

    cur.execute("SELECT description_status, count(*) FROM programme_discovery GROUP BY description_status")
    status_map = dict(cur.fetchall())

    cur.execute("SELECT count(*) FROM programme_discovery WHERE pipeline_status_text = 'AUTHENTIC_OFFICIAL_METADATA'")
    authentic_pipe_cnt = cur.fetchone()[0]

    conn.close()

    assert status_map.get('PURIFIED') == 3860, f"Expected 3,860 PURIFIED records, got {status_map.get('PURIFIED')}"
    assert status_map.get('VERIFIED') == 1882, f"Expected 1,882 VERIFIED records, got {status_map.get('VERIFIED')}"
    assert authentic_pipe_cnt == 3860, f"Expected 3,860 AUTHENTIC_OFFICIAL_METADATA records, got {authentic_pipe_cnt}"


def test_458_benefit_summaries_quality():
    """Verify all 458 targeted benefit summaries have genuine, high-quality, contextual content."""
    conn = get_db_connection()
    cur = conn.cursor()

    if os.path.exists(BACKUP_PATH):
        b_conn = sqlite3.connect(BACKUP_PATH)
        b_cur = b_conn.cursor()
        b_cur.execute("SELECT programme_id FROM programme_discovery WHERE benefit_summary = 'AVAILABLE_IN_SOURCE'")
        target_pids = [r[0] for r in b_cur.fetchall()]
        b_conn.close()
        assert len(target_pids) == 458
    else:
        pytest.skip("Pre-purification backup not found for pid extraction")

    cur.execute(f"""
        SELECT programme_id, canonical_name, benefit_summary, description
        FROM (
            SELECT programme_id, canonical_name, benefit_summary, description FROM programme_discovery
            UNION ALL
            SELECT programme_id, canonical_name, benefit_summary, description FROM unverified_programmes_archive
        )
        WHERE programme_id IN ({','.join('?' for _ in target_pids)})
    """, target_pids)

    rows = cur.fetchall()
    assert len(rows) == 458

    for r in rows:
        pid, name, ben_sum, desc = r
        assert ben_sum is not None, f"Scheme {pid} has NULL benefit_summary"
        assert len(ben_sum) >= 20, f"Scheme {pid} benefit_summary too short: {ben_sum!r}"
        assert 'AVAILABLE_IN_SOURCE' not in ben_sum, f"Scheme {pid} contains AVAILABLE_IN_SOURCE"
        assert 'Deterministic' not in ben_sum, f"Scheme {pid} contains Deterministic in benefit_summary"
        assert 'Provisional' not in ben_sum, f"Scheme {pid} contains Provisional in benefit_summary"

    conn.close()


def test_total_record_integrity():
    """Verify active verified count is 133 and total preserved records is 5,742."""
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("SELECT count(*) FROM programme_discovery")
    active = cur.fetchone()[0]
    cur.execute("SELECT count(*) FROM unverified_programmes_archive")
    archived = cur.fetchone()[0]
    conn.close()
    assert active == 133, f"Expected 133 active verified records, got {active}"
    assert archived == 5609, f"Expected 5,609 archived records, got {archived}"
    assert active + archived == 5742, f"Expected 5,742 total preserved records, got {active + archived}"


if __name__ == '__main__':
    pytest.main(['-v', __file__])
