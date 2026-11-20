#!/usr/bin/env python3
"""
CIVIXAI — PRODUCTION REMEDIATION INDEPENDENT VERIFICATION SCRIPT
================================================================
Empirical verification of Phases 1, 2, and 3 database remediation in data/civix.db.
"""

import json
import sqlite3
from pathlib import Path

DB_PATH = Path("data/civix.db")

def verify():
    print(f"[*] Verifying database: {DB_PATH}")
    assert DB_PATH.exists(), f"Database not found at {DB_PATH}"

    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    c = conn.cursor()

    # 1. Total rows in programme_discovery
    c.execute("SELECT COUNT(*) FROM programme_discovery;")
    total_disc = c.fetchone()[0]
    print(f"[1] Total programme_discovery rows: {total_disc} (Expected: 5742)")
    assert total_disc == 5742, f"Expected 5742, got {total_disc}"

    # 2. Commercial products count
    c.execute("SELECT COUNT(*) FROM programme_discovery WHERE is_commercial = 1;")
    comm_cnt = c.fetchone()[0]
    print(f"[2] Commercial products (is_commercial=1): {comm_cnt} (Expected: 5)")
    assert comm_cnt == 5, f"Expected 5, got {comm_cnt}"

    c.execute("SELECT programme_id, canonical_name, is_commercial, is_welfare_scheme, classification_type FROM programme_discovery WHERE is_commercial = 1;")
    for row in c.fetchall():
        print(f"    - {row['programme_id']}: welfare={row['is_welfare_scheme']}, class={row['classification_type']}")
        assert row["is_welfare_scheme"] == 0, f"Commercial product {row['programme_id']} marked as welfare!"
        assert row["classification_type"] == "COMMERCIAL_PRODUCT"

    # 3. Administrative services count
    c.execute("SELECT COUNT(*) FROM programme_discovery WHERE is_administrative_service = 1;")
    admin_cnt = c.fetchone()[0]
    print(f"[3] Administrative services (is_administrative_service=1): {admin_cnt} (Expected: 23)")
    assert admin_cnt == 23, f"Expected 23, got {admin_cnt}"

    c.execute("SELECT COUNT(*) FROM programme_discovery WHERE is_administrative_service = 1 AND is_welfare_scheme = 1;")
    admin_welfare_conflicts = c.fetchone()[0]
    assert admin_welfare_conflicts == 0, f"Found {admin_welfare_conflicts} admin services marked as welfare!"

    # 4. json.loads on eligibility_rules.expected_value
    c.execute("SELECT id, expected_value FROM eligibility_rules WHERE expected_value IS NOT NULL;")
    rules = c.fetchall()
    failing_json = []
    for r in rules:
        try:
            json.loads(r["expected_value"])
        except Exception as e:
            failing_json.append((r["id"], r["expected_value"], str(e)))
    print(f"[4] Total rules checked: {len(rules)}, Failing json.loads: {len(failing_json)} (Expected: 0)")
    assert len(failing_json) == 0, f"Failed rules: {failing_json}"

    # 5. PMJJBY join with version 44
    c.execute("""
    SELECT s.id, s.canonical_name, s.current_version_number, sv.id as active_version_id,
           (SELECT COUNT(*) FROM eligibility_rules er WHERE er.scheme_version_id = sv.id) as rule_count,
           (SELECT COUNT(*) FROM benefits b WHERE b.scheme_version_id = sv.id) as benefit_count,
           (SELECT COUNT(*) FROM document_requirements dr WHERE dr.scheme_version_id = sv.id) as doc_count
    FROM schemes s
    JOIN scheme_versions sv ON sv.scheme_id = s.id AND sv.version_number = s.current_version_number
    WHERE s.id = 'pm_jeevan_jyoti_bima_v2';
    """)
    pmjjby = c.fetchone()
    print(f"[5] PMJJBY Version: {pmjjby['current_version_number']} (Expected: 44), Active Version: {pmjjby['active_version_id']}")
    print(f"    Rules: {pmjjby['rule_count']}, Benefits: {pmjjby['benefit_count']}, Docs: {pmjjby['doc_count']}")
    assert pmjjby["current_version_number"] == 44
    assert pmjjby["rule_count"] == 4
    assert pmjjby["benefit_count"] == 1
    assert pmjjby["doc_count"] == 2

    # 6. Canonical schemes integrity
    c.execute("SELECT COUNT(*) FROM canonical_schemes;")
    canonical_cnt = c.fetchone()[0]
    print(f"[6] Total canonical schemes: {canonical_cnt} (Expected: >= 200)")
    assert canonical_cnt >= 200

    c.execute("""
    SELECT COUNT(*) FROM programme_discovery
    WHERE canonical_scheme_id IS NULL 
       OR canonical_scheme_id NOT IN (SELECT canonical_id FROM canonical_schemes);
    """)
    unmapped_canonical = c.fetchone()[0]
    print(f"    Unmapped or orphaned canonical_scheme_id references: {unmapped_canonical} (Expected: 0)")
    assert unmapped_canonical == 0

    # 7. Description segregation
    c.execute("SELECT COUNT(*) FROM programme_discovery WHERE description_status = 'STATUS_FLAG_ONLY';")
    flag_cnt = c.fetchone()[0]
    print(f"[7] Schemes with description_status = 'STATUS_FLAG_ONLY': {flag_cnt} (Expected: 3860)")
    assert flag_cnt == 3860

    c.execute("SELECT COUNT(*) FROM programme_discovery WHERE description_status = 'STATUS_FLAG_ONLY' AND (provisional_summary IS NULL OR LENGTH(TRIM(provisional_summary)) = 0);")
    empty_summary_cnt = c.fetchone()[0]
    print(f"    Empty provisional summaries: {empty_summary_cnt} (Expected: 0)")
    assert empty_summary_cnt == 0

    print("\n[ALL EMPIRICAL VERIFICATIONS PASSED SUCCESSFULLY!]")
    conn.close()

if __name__ == "__main__":
    verify()
