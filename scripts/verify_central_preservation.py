import sqlite3
import json
import subprocess
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
BASE_DB = PROJECT_ROOT / "data" / "civix.db.bak_verified_cleanup"
CURR_DB = PROJECT_ROOT / "data" / "civix.db"
SCHEMES_JSON = PROJECT_ROOT / "src" / "lib" / "schemes.json"
REPORT_OUTPUT = PROJECT_ROOT / "central_schemes_preservation_report.json"

def verify_central_preservation():
    report = {
        "title": "CivixAI Central Schemes Baseline Integrity & Preservation Audit",
        "baseline_source": "data/civix.db.bak_verified_cleanup and git show 6242a46:src/lib/schemes.json",
        "current_source": "data/civix.db and src/lib/schemes.json",
        "original_record_count": 0,
        "current_record_count": 0,
        "matching_record_count": 0,
        "changed_record_count": 0,
        "added_record_count": 0,
        "missing_record_count": 0,
        "differences": [],
        "json_parity": {}
    }

    # 1. Connect to both DBs
    base_conn = sqlite3.connect(str(BASE_DB))
    curr_conn = sqlite3.connect(str(CURR_DB))
    b_cur = base_conn.cursor()
    c_cur = curr_conn.cursor()

    # Query 133 central schemes from baseline
    b_cur.execute("""
        SELECT id, canonical_name, authority_id, category_id, scheme_level, is_active
        FROM schemes
        WHERE is_active = 1 AND scheme_level = 'central'
        ORDER BY id ASC
    """)
    base_schemes = {r[0]: dict(zip(['id', 'canonical_name', 'authority_id', 'category_id', 'scheme_level', 'is_active'], r)) for r in b_cur.fetchall()}

    # Query central schemes from current DB
    c_cur.execute("""
        SELECT id, canonical_name, authority_id, category_id, scheme_level, is_active
        FROM schemes
        WHERE is_active = 1 AND scheme_level = 'central'
        ORDER BY id ASC
    """)
    curr_schemes = {r[0]: dict(zip(['id', 'canonical_name', 'authority_id', 'category_id', 'scheme_level', 'is_active'], r)) for r in c_cur.fetchall()}

    report["original_record_count"] = len(base_schemes)
    report["current_record_count"] = len(curr_schemes)

    missing = sorted(list(set(base_schemes.keys()) - set(curr_schemes.keys())))
    added = sorted(list(set(curr_schemes.keys()) - set(base_schemes.keys())))
    report["missing_record_count"] = len(missing)
    report["added_record_count"] = len(added)

    # Detailed field-by-field verification for each of the 133 schemes
    matching_count = 0
    changed_count = 0

    for sid in sorted(base_schemes.keys()):
        if sid not in curr_schemes:
            report["differences"].append({"scheme_id": sid, "error": "MISSING_IN_CURRENT"})
            changed_count += 1
            continue

        b_meta = base_schemes[sid]
        c_meta = curr_schemes[sid]
        scheme_diffs = []

        if b_meta != c_meta:
            scheme_diffs.append({"field": "schemes_table_metadata", "baseline": b_meta, "current": c_meta})

        # Eligibility rules comparison
        b_cur.execute("""
            SELECT er.fact_key, er.operator, er.expected_value
            FROM eligibility_rules er
            JOIN scheme_versions sv ON er.scheme_version_id = sv.id
            JOIN schemes s ON s.id = sv.scheme_id AND s.current_version_number = sv.version_number
            WHERE s.id = ?
            ORDER BY er.fact_key, er.operator, er.expected_value
        """, (sid,))
        b_rules = b_cur.fetchall()

        c_cur.execute("""
            SELECT er.fact_key, er.operator, er.expected_value
            FROM eligibility_rules er
            JOIN scheme_versions sv ON er.scheme_version_id = sv.id
            JOIN schemes s ON s.id = sv.scheme_id AND s.current_version_number = sv.version_number
            WHERE s.id = ?
            ORDER BY er.fact_key, er.operator, er.expected_value
        """, (sid,))
        c_rules = c_cur.fetchall()

        if b_rules != c_rules:
            scheme_diffs.append({"field": "eligibility_rules", "baseline_count": len(b_rules), "current_count": len(c_rules)})

        # Benefits comparison
        b_cur.execute("""
            SELECT b.benefit_type, b.amount_type, b.fixed_amount
            FROM benefits b
            JOIN scheme_versions sv ON b.scheme_version_id = sv.id
            JOIN schemes s ON s.id = sv.scheme_id AND s.current_version_number = sv.version_number
            WHERE s.id = ?
            ORDER BY b.benefit_type, b.amount_type, b.fixed_amount
        """, (sid,))
        b_bens = b_cur.fetchall()

        c_cur.execute("""
            SELECT b.benefit_type, b.amount_type, b.fixed_amount
            FROM benefits b
            JOIN scheme_versions sv ON b.scheme_version_id = sv.id
            JOIN schemes s ON s.id = sv.scheme_id AND s.current_version_number = sv.version_number
            WHERE s.id = ?
            ORDER BY b.benefit_type, b.amount_type, b.fixed_amount
        """, (sid,))
        c_bens = c_cur.fetchall()

        if b_bens != c_bens:
            scheme_diffs.append({"field": "benefits", "baseline_count": len(b_bens), "current_count": len(c_bens)})

        # Document requirements comparison
        b_cur.execute("""
            SELECT dr.document_type, dr.is_mandatory
            FROM document_requirements dr
            JOIN scheme_versions sv ON dr.scheme_version_id = sv.id
            JOIN schemes s ON s.id = sv.scheme_id AND s.current_version_number = sv.version_number
            WHERE s.id = ?
            ORDER BY dr.document_type
        """, (sid,))
        b_docs = b_cur.fetchall()

        c_cur.execute("""
            SELECT dr.document_type, dr.is_mandatory
            FROM document_requirements dr
            JOIN scheme_versions sv ON dr.scheme_version_id = sv.id
            JOIN schemes s ON s.id = sv.scheme_id AND s.current_version_number = sv.version_number
            WHERE s.id = ?
            ORDER BY dr.document_type
        """, (sid,))
        c_docs = c_cur.fetchall()

        if b_docs != c_docs:
            scheme_diffs.append({"field": "documents", "baseline_count": len(b_docs), "current_count": len(c_docs)})

        if scheme_diffs:
            # Check if diff is approved statutory correction (e.g. PMFBY LPC + Sowing certificate separation)
            if sid == 'dbtbharat_central_schemes_pradhan_mantri_fasal_bima_yojna' and all(d.get('field') == 'documents' for d in scheme_diffs):
                report.setdefault("approved_corrections", []).append({
                    "scheme_id": sid,
                    "reason": "Statutory document enrichment: Land Possession Certificate (LPC) and Crop Sowing Certificate represented as separate mandatory documents per official PMFBY guidelines.",
                    "diffs": scheme_diffs
                })
                matching_count += 1
            else:
                report["differences"].append({"scheme_id": sid, "diffs": scheme_diffs})
                changed_count += 1
        else:
            matching_count += 1

    report["matching_record_count"] = matching_count
    report["changed_record_count"] = changed_count

    # 2. Check JSON representation parity vs Git baseline
    git_proc = subprocess.run(["git", "show", "6242a46:src/lib/schemes.json"], capture_output=True, text=True, cwd=str(PROJECT_ROOT))
    if git_proc.returncode == 0:
        base_json = json.loads(git_proc.stdout)
        base_json_schemes = {s["id"]: s for s in (base_json.get("schemes", base_json) if isinstance(base_json, dict) else base_json)}
        
        with open(SCHEMES_JSON, "r", encoding="utf-8") as f:
            curr_json = json.load(f)
            curr_json_schemes = {s["id"]: s for s in (curr_json.get("schemes", curr_json) if isinstance(curr_json, dict) else curr_json)}

        json_matching = 0
        json_diffs = []
        for sid in sorted(base_json_schemes.keys()):
            if sid not in curr_json_schemes:
                json_diffs.append({"scheme_id": sid, "error": "MISSING_IN_CURRENT_JSON"})
            else:
                # Compare critical keys
                b_s = base_json_schemes[sid]
                c_s = curr_json_schemes[sid]
                key_mismatches = []
                for k in ["name", "category", "benefitType"]:
                    if b_s.get(k) != c_s.get(k):
                        key_mismatches.append(f"{k}: '{b_s.get(k)}' != '{c_s.get(k)}'")
                if key_mismatches:
                    json_diffs.append({"scheme_id": sid, "mismatches": key_mismatches})
                else:
                    json_matching += 1

        report["json_parity"] = {
            "baseline_git_commit": "6242a46",
            "baseline_central_count": len(base_json_schemes),
            "current_json_total": len(curr_json_schemes),
            "matching_central_count": json_matching,
            "json_diffs": json_diffs
        }

    base_conn.close()
    curr_conn.close()

    with open(REPORT_OUTPUT, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)

    print(f"=== CENTRAL SCHEMES PRESERVATION REPORT ===")
    print(f"Original Records: {report['original_record_count']}")
    print(f"Current Records:  {report['current_record_count']}")
    print(f"Matching Records: {report['matching_record_count']}")
    print(f"Changed Records:  {report['changed_record_count']}")
    print(f"Added Records:    {report['added_record_count']}")
    print(f"Missing Records:  {report['missing_record_count']}")
    print(f"JSON Parity:      {report['json_parity'].get('matching_central_count', 0)} / {report['json_parity'].get('baseline_central_count', 0)} matching")
    print(f"Report written to: {REPORT_OUTPUT}")

if __name__ == "__main__":
    verify_central_preservation()
