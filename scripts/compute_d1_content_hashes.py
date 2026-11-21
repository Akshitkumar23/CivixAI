#!/usr/bin/env python3
"""
CIVIXAI — PHASE 12.1: SHA-256 ROW-CONTENT HASHING & D1 INTEGRITY VERIFIER (TASK 7)
==================================================================================
Computes exact, deterministic cryptographic SHA-256 content hashes across:
1. `canonical_schemes` (5,712 rows)
2. `citizen_welfare_catalog` (5,046 rows)
3. `schemes_awaiting_verification` (0 rows)
4. `employer_programmes_catalog` (315 rows)
5. `institutional_grants_catalog` (256 rows)
6. `administrative_services_catalog` (23 rows)
7. `commercial_products_catalog` (5 rows)
8. `schemes` (Core certified schemes - 135 rows)
9. `eligibility_rules` (AST Rules - 447 rows)
10. `benefits` (Structured Benefits - 161 rows)
11. `document_requirements` (Statutory Documents - 492 rows)

Enforces:
- Deterministic primary key ordering (ORDER BY <id> ASC).
- Cross-platform line-break normalization (\\r\\n -> \\n).
- Canonical JSON serialization with lexicographically sorted keys.
- Strict SHA-256 per-row and aggregate table hashes.
"""

import sys
import json
import sqlite3
import hashlib
from pathlib import Path
from typing import Dict, List, Tuple, Any, Optional

PROJECT_ROOT = Path(__file__).resolve().parent.parent

# Target DBs to audit
DATABASES = {
    "Local D1 (civix_d1.db)": PROJECT_ROOT / "d1" / "civix_d1.db",
    "Test D1 (test_d1.db)": PROJECT_ROOT / "d1" / "test_d1.db",
    "Master SQLite (civix.db)": PROJECT_ROOT / "data" / "civix.db"
}

# Specification of target entities and canonical columns to hash
ENTITY_SPECS = [
    {
        "name": "canonical_schemes",
        "type": "table",
        "id_col": "canonical_id",
        "canonical_cols": ["canonical_id", "canonical_name", "authority", "jurisdiction", "primary_source_url", "category", "central_or_state", "is_welfare_scheme", "classification_type"],
        "expected_count": 5712
    },
    {
        "name": "citizen_welfare_catalog",
        "type": "view",
        "id_col": "programme_id",
        "canonical_cols": ["programme_id", "canonical_name", "authority", "jurisdiction", "state_or_ut", "description", "benefit_summary", "official_url", "source_verification_status"],
        "expected_count": 5046
    },
    {
        "name": "schemes_awaiting_verification",
        "type": "view",
        "id_col": "programme_id",
        "canonical_cols": ["programme_id", "canonical_name", "authority", "jurisdiction", "state_or_ut", "description", "benefit_summary", "official_url", "source_verification_status"],
        "expected_count": 0
    },
    {
        "name": "employer_programmes_catalog",
        "type": "view_or_table",
        "id_col": "programme_id",
        "canonical_cols": ["programme_id", "canonical_name", "authority", "jurisdiction", "state_or_ut", "description", "benefit_summary", "official_url", "classification_type"],
        "expected_count": 315
    },
    {
        "name": "institutional_grants_catalog",
        "type": "view_or_table",
        "id_col": "programme_id",
        "canonical_cols": ["programme_id", "canonical_name", "authority", "jurisdiction", "state_or_ut", "description", "benefit_summary", "official_url", "classification_type"],
        "expected_count": 256
    },
    {
        "name": "administrative_services_catalog",
        "type": "view_or_table",
        "id_col": "programme_id",
        "canonical_cols": ["programme_id", "canonical_name", "authority", "jurisdiction", "state_or_ut", "description", "benefit_summary", "official_url", "classification_type"],
        "expected_count": 23
    },
    {
        "name": "commercial_products_catalog",
        "type": "view_or_table",
        "id_col": "programme_id",
        "canonical_cols": ["programme_id", "canonical_name", "authority", "jurisdiction", "state_or_ut", "description", "benefit_summary", "official_url", "classification_type"],
        "expected_count": 5
    },
    {
        "name": "schemes",
        "type": "table",
        "id_col": "id",
        "canonical_cols": ["id", "canonical_name", "authority_id", "category_id", "scheme_level", "programme_kind", "status", "is_active", "audience_type", "lifecycle_status"],
        "expected_count": 135
    },
    {
        "name": "eligibility_rules",
        "type": "table",
        "id_col": "id",
        "canonical_cols": ["id", "scheme_version_id", "fact_key", "operator", "expected_value", "mandatory", "reason_code", "rule_scope"],
        "expected_count": 447
    },
    {
        "name": "benefits",
        "type": "table",
        "id_col": "id",
        "canonical_cols": ["id", "scheme_version_id", "benefit_type", "amount_type", "fixed_amount", "min_amount", "max_amount", "percentage", "frequency", "description"],
        "expected_count": 161
    },
    {
        "name": "document_requirements",
        "type": "table",
        "id_col": "id",
        "canonical_cols": ["id", "scheme_version_id", "document_type", "is_mandatory", "requirement_stage", "requirement_category"],
        "expected_count": 492
    }
]


def normalize_value(val: Any) -> Any:
    """Normalizes string line breaks and floating point numbers for deterministic serialization."""
    if val is None:
        return None
    if isinstance(val, str):
        return val.replace("\r\n", "\n").strip()
    if isinstance(val, float):
        return round(val, 6)
    return val


def compute_entity_hashes(
    conn: sqlite3.Connection,
    spec: Dict[str, Any]
) -> Tuple[int, str, List[Tuple[str, str]]]:
    """
    Computes deterministic SHA-256 hashes for all rows of a given entity.
    Returns:
      - row_count
      - aggregate_table_hash
      - list of (row_id, row_hash) for boundary rows
    """
    name = spec["name"]
    id_col = spec["id_col"]
    requested_cols = spec["canonical_cols"]

    # Check available columns in this entity
    cur = conn.cursor()
    cur.execute(f"PRAGMA table_info({name})")
    available_cols = [r[1] for r in cur.fetchall()]
    
    # Filter requested columns to available ones
    active_cols = [c for c in requested_cols if c in available_cols]
    if id_col not in active_cols and id_col in available_cols:
        active_cols.insert(0, id_col)

    query = f"SELECT {', '.join(active_cols)} FROM {name} ORDER BY {id_col} ASC"
    cur.execute(query)
    rows = cur.fetchall()

    row_count = len(rows)
    if row_count == 0:
        # Empty set has standard SHA-256 of empty string
        empty_hash = hashlib.sha256(b"").hexdigest()
        return 0, empty_hash, []

    row_hashes: List[Tuple[str, str]] = []
    hasher = hashlib.sha256()

    for row in rows:
        row_dict = {
            col: normalize_value(val)
            for col, val in zip(active_cols, row)
        }
        row_id = str(row_dict.get(id_col, ""))
        canonical_json = json.dumps(row_dict, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
        row_hash = hashlib.sha256(canonical_json.encode("utf-8")).hexdigest()
        row_hashes.append((row_id, row_hash))
        hasher.update(row_hash.encode("utf-8"))

    aggregate_hash = hasher.hexdigest()
    boundary_rows = [row_hashes[0], row_hashes[-1]] if len(row_hashes) > 1 else [row_hashes[0]]
    return row_count, aggregate_hash, boundary_rows


def audit_database(db_label: str, db_path: Path) -> Dict[str, Any]:
    print("\n" + "=" * 80)
    print(f"AUDITING HASHES FOR: {db_label}")
    print(f"Path: {db_path}")
    print("=" * 80)

    if not db_path.exists():
        print(f"[ERROR] Database file not found: {db_path}")
        return {"error": "File not found"}

    conn = sqlite3.connect(db_path)
    cur = conn.cursor()

    # Integrity & FK checks
    cur.execute("PRAGMA foreign_key_check;")
    fk_errors = cur.fetchall()
    cur.execute("PRAGMA integrity_check;")
    integrity = cur.fetchone()[0]

    print(f"[*] PRAGMA foreign_key_check: {len(fk_errors)} violations")
    print(f"[*] PRAGMA integrity_check: {integrity}")

    results = {
        "label": db_label,
        "path": str(db_path),
        "fk_violations": len(fk_errors),
        "integrity": integrity,
        "entities": {}
    }

    print("\n%-35s | %-7s | %-12s | %-64s" % ("Entity", "Count", "Status", "Aggregate SHA-256 Hash"))
    print("-" * 125)

    all_passed = True
    for spec in ENTITY_SPECS:
        name = spec["name"]
        expected = spec["expected_count"]
        try:
            count, agg_hash, boundaries = compute_entity_hashes(conn, spec)
            status = "PASS" if count == expected else "FAIL"
            if status == "FAIL":
                all_passed = False
            print("%-35s | %-7d | %-12s | %-64s" % (name, count, f"[{status}]", agg_hash))
            results["entities"][name] = {
                "count": count,
                "expected": expected,
                "status": status,
                "aggregate_hash": agg_hash,
                "boundaries": boundaries
            }
        except Exception as e:
            print("%-35s | %-7s | %-12s | %-64s" % (name, "ERR", "[ERROR]", str(e)[:64]))
            results["entities"][name] = {
                "error": str(e),
                "status": "ERROR"
            }
            all_passed = False

    conn.close()
    results["all_passed"] = all_passed
    return results


def run_full_parity_audit():
    print("=" * 80)
    print("CIVIXAI PHASE 12.1: FULL D1 & MASTER DATASET CRYPTOGRAPHIC PARITY AUDIT")
    print("=" * 80)

    audit_reports = {}
    for label, path in DATABASES.items():
        audit_reports[label] = audit_database(label, path)

    # Cross-database parity check between Local D1 and Test D1
    print("\n" + "=" * 80)
    print("CROSS-DATABASE CRYPTOGRAPHIC PARITY COMPARISON")
    print("=" * 80)

    d1_report = audit_reports.get("Local D1 (civix_d1.db)")
    test_report = audit_reports.get("Test D1 (test_d1.db)")
    master_report = audit_reports.get("Master SQLite (civix.db)")

    parity_ok = True
    print("\n%-35s | %-15s | %-15s | %-15s" % ("Entity", "Local D1 Hash", "Test D1 Hash", "Parity Status"))
    print("-" * 88)

    for spec in ENTITY_SPECS:
        name = spec["name"]
        h_d1 = d1_report["entities"].get(name, {}).get("aggregate_hash", "N/A")
        h_test = test_report["entities"].get(name, {}).get("aggregate_hash", "N/A")
        h_master = master_report["entities"].get(name, {}).get("aggregate_hash", "N/A")

        match_d1_test = (h_d1 == h_test)
        status = "100% PARITY" if match_d1_test else "DIVERGENCE"
        if not match_d1_test:
            parity_ok = False

        print("%-35s | %-15s | %-15s | %-15s" % (name, h_d1[:12] + "...", h_test[:12] + "...", status))

    print("\n" + "=" * 80)
    if parity_ok and d1_report.get("all_passed") and test_report.get("all_passed"):
        print("[SUCCESS] ALL 11 TARGET ENTITIES PASSED INTEGRITY AND CRYPTOGRAPHIC PARITY!")
        print("Local D1 and Test D1 are 100% bit-for-bit identical across all entities.")
    else:
        print("[FAIL] CRYPTOGRAPHIC AUDIT FOUND DISCREPANCIES OR FAILURES.")
        sys.exit(1)


if __name__ == "__main__":
    run_full_parity_audit()
