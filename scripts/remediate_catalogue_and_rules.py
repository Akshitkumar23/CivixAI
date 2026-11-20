#!/usr/bin/env python3
"""
CIVIXAI — PRODUCTION REMEDIATION & RULES REPAIR SCRIPT
======================================================
Remediate catalogue, canonical deduplication, description segregation,
and eligibility rules in data/civix.db with 100% non-destructive invariants.

INVARIANTS:
1. No destructive row deletion: all 5,742 rows in programme_discovery and
   all 135 rows in schemes remain intact.
2. Additive columns on programme_discovery for clean separation.
3. 5 Commercial retail products: is_commercial = 1, is_welfare_scheme = 0, classification_type = 'COMMERCIAL_PRODUCT'.
4. 23 Citizen administrative services: is_administrative_service = 1, is_welfare_scheme = 0, classification_type = 'ADMINISTRATIVE_SERVICE'.
5. Deduplicate multi-scraper clusters into canonical_schemes table and map canonical_scheme_id.
6. Isolate 3,860 pipeline status descriptions into pipeline_status_text and generate clean provisional_summary.
7. Set PMJJBY current_version_number = 44 in schemes.
8. Normalize bare strings in eligibility_rules.expected_value to valid JSON strings.
"""

import os
import re
import json
import sqlite3
import unicodedata
from pathlib import Path
from collections import defaultdict

PROJECT_ROOT = Path(__file__).resolve().parent.parent
DB_PATH = PROJECT_ROOT / "data" / "civix.db"

KNOWN_COMMERCIAL_IDS = [
    "bajaj_sbi_personal_loan",
    "hdfc_credila_education_loan",
    "hdfc_icici_term_life",
    "star_niva_health_insurance",
    "zerodha_groww_sip",
]

KNOWN_ADMIN_SERVICE_IDS = [
    "npi_rapf",
    "npi_rhc",
    "npi_wcbplpfruauk",
]

SCRAPED_ARTIFACT_IDS = [
    "pmjay_insurance_vision_mission",
    "pmjay_insurance_read_more_about_th_delhi_becomes_35th_state_ut_to_implement_",
    "pmjay_insurance_th_delhi_becomes_35th_state_ut_to_implement_ayushman_bharat_",
    "pmjay_insurance_cghs_scheme_convergence_resources",
    "scholarships_gov_nodal_officers_scheme_wise",
    "pm_kisan_details_the_department_has_identified_certain_suspected_cases_that_m",
]


def slugify(text: str) -> str:
    """Generate a clean ASCII alphanumeric slug."""
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii")
    text = re.sub(r"[^\w\s-]", "", text).strip().lower()
    return re.sub(r"[-\s]+", "_", text)


def normalize_scheme_name(name: str, prefix_len: int = 54) -> str:
    """Normalize scheme title by lowercasing, stripping parentheticals, punctuation and whitespace."""
    t = name.lower()
    t = re.sub(r"\(.*?\)", "", t)
    t = re.sub(r"[^a-z0-9\s]", " ", t)
    t = re.sub(r"\s+", " ", t).strip()
    if prefix_len:
        t = t[:prefix_len].strip()
    return t


def remediate_database(db_path: Path):
    print(f"[*] Opening database: {db_path}")
    conn = sqlite3.connect(str(db_path))
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode = WAL;")
    conn.execute("PRAGMA foreign_keys = OFF;")  # Turned off during schema additions / bulk updates
    cursor = conn.cursor()

    # ---------------------------------------------------------
    # 1. ADD ADDITIVE COLUMNS ON programme_discovery
    # ---------------------------------------------------------
    print("[1] Verifying and adding columns to programme_discovery...")
    cursor.execute("PRAGMA table_info(programme_discovery);")
    existing_cols = {row["name"] for row in cursor.fetchall()}

    columns_to_add = [
        ("classification_type", "VARCHAR(64) DEFAULT 'CITIZEN_WELFARE'"),
        ("is_welfare_scheme", "INTEGER DEFAULT 1"),
        ("is_commercial", "INTEGER DEFAULT 0"),
        ("is_administrative_service", "INTEGER DEFAULT 0"),
        ("canonical_scheme_id", "VARCHAR(128)"),
        ("description_status", "VARCHAR(32) DEFAULT 'VERIFIED'"),
        ("pipeline_status_text", "TEXT"),
        ("provisional_summary", "TEXT"),
    ]

    for col_name, col_type in columns_to_add:
        if col_name not in existing_cols:
            print(f"    Adding column: {col_name} {col_type}")
            cursor.execute(f"ALTER TABLE programme_discovery ADD COLUMN {col_name} {col_type};")

    conn.commit()

    # ---------------------------------------------------------
    # 2. CREATE canonical_schemes TABLE
    # ---------------------------------------------------------
    print("[2] Creating canonical_schemes table if not exists...")
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS canonical_schemes (
        canonical_id VARCHAR PRIMARY KEY,
        canonical_name TEXT NOT NULL,
        category TEXT,
        central_or_state TEXT,
        authority TEXT,
        source_record_count INTEGER,
        primary_source_url TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)
    conn.commit()

    # ---------------------------------------------------------
    # 3. CLASSIFICATION LOGIC
    # ---------------------------------------------------------
    print("[3] Applying non-destructive classification...")

    # Default all to CITIZEN_WELFARE first
    cursor.execute("""
    UPDATE programme_discovery
    SET classification_type = 'CITIZEN_WELFARE',
        is_welfare_scheme = 1,
        is_commercial = 0,
        is_administrative_service = 0;
    """)

    # A. Commercial Products (5 rows)
    comm_placeholders = ",".join("?" for _ in KNOWN_COMMERCIAL_IDS)
    cursor.execute(f"""
    UPDATE programme_discovery
    SET is_commercial = 1,
        is_welfare_scheme = 0,
        classification_type = 'COMMERCIAL_PRODUCT'
    WHERE programme_id IN ({comm_placeholders});
    """, KNOWN_COMMERCIAL_IDS)
    print(f"    Commercial products classified: {cursor.rowcount} rows")

    # B. Citizen Administrative Services (23 rows)
    admin_placeholders = ",".join("?" for _ in KNOWN_ADMIN_SERVICE_IDS)
    cursor.execute(f"""
    UPDATE programme_discovery
    SET is_administrative_service = 1,
        is_welfare_scheme = 0,
        classification_type = 'ADMINISTRATIVE_SERVICE'
    WHERE programme_id LIKE 'gov_services_portal_%' OR programme_id IN ({admin_placeholders});
    """, KNOWN_ADMIN_SERVICE_IDS)
    print(f"    Administrative services classified: {cursor.rowcount} rows")

    # C. Employer Programmes (315 rows)
    cursor.execute("""
    UPDATE programme_discovery
    SET is_welfare_scheme = 0,
        classification_type = 'EMPLOYER_PROGRAMME'
    WHERE eligibility_status = 'EMPLOYER_ONLY'
      AND is_commercial = 0
      AND is_administrative_service = 0;
    """)
    print(f"    Employer programmes classified: {cursor.rowcount} rows")

    # D. Institutional Grants (256 rows)
    cursor.execute("""
    UPDATE programme_discovery
    SET is_welfare_scheme = 0,
        classification_type = 'INSTITUTIONAL_GRANT'
    WHERE eligibility_status = 'INSTITUTIONAL_ONLY'
      AND is_commercial = 0
      AND is_administrative_service = 0;
    """)
    print(f"    Institutional grants classified: {cursor.rowcount} rows")

    # E. Implementation Components (48 rows)
    cursor.execute("""
    UPDATE programme_discovery
    SET is_welfare_scheme = 0,
        classification_type = 'IMPLEMENTATION_COMPONENT'
    WHERE eligibility_status = 'IMPLEMENTATION_COMPONENT'
      AND is_commercial = 0
      AND is_administrative_service = 0;
    """)
    print(f"    Implementation components classified: {cursor.rowcount} rows")

    # F. Departmental Programmes (21 rows)
    cursor.execute("""
    UPDATE programme_discovery
    SET is_welfare_scheme = 0,
        classification_type = 'DEPARTMENTAL_PROGRAMME'
    WHERE eligibility_status = 'DEPARTMENT_ONLY'
      AND is_commercial = 0
      AND is_administrative_service = 0;
    """)
    print(f"    Departmental programmes classified: {cursor.rowcount} rows")

    # G. Open Government Data (8 rows)
    cursor.execute("""
    UPDATE programme_discovery
    SET is_welfare_scheme = 0,
        classification_type = 'OPEN_GOVERNMENT_DATA'
    WHERE official_url LIKE '%data.gov.in%'
      AND is_commercial = 0
      AND is_administrative_service = 0;
    """)
    print(f"    OGD datasets classified: {cursor.rowcount} rows")

    # H. Scraped Artifacts (6 rows)
    art_placeholders = ",".join("?" for _ in SCRAPED_ARTIFACT_IDS)
    cursor.execute(f"""
    UPDATE programme_discovery
    SET is_welfare_scheme = 0,
        classification_type = 'SCRAPED_ARTIFACT'
    WHERE programme_id IN ({art_placeholders})
      AND is_commercial = 0
      AND is_administrative_service = 0;
    """, SCRAPED_ARTIFACT_IDS)
    print(f"    Scraped artifacts classified: {cursor.rowcount} rows")

    # I. Informational Pages (14 rows remaining)
    cursor.execute("""
    UPDATE programme_discovery
    SET is_welfare_scheme = 0,
        classification_type = 'INFORMATIONAL_PAGE'
    WHERE eligibility_status = 'INFORMATIONAL'
      AND is_commercial = 0
      AND is_administrative_service = 0
      AND classification_type = 'CITIZEN_WELFARE';
    """)
    print(f"    Informational pages classified: {cursor.rowcount} rows")

    conn.commit()

    # ---------------------------------------------------------
    # 4. CANONICAL SCHEMES & DEDUPLICATION MAPPING
    # ---------------------------------------------------------
    print("[4] Generating canonical schemes and deduplication mapping...")

    # Clear canonical_schemes table for clean idempotent rebuild
    cursor.execute("DELETE FROM canonical_schemes;")

    cursor.execute("""
    SELECT programme_id, canonical_name, category, jurisdiction, authority, official_url, state_or_ut, ministry
    FROM programme_discovery
    ORDER BY programme_id;
    """)
    all_discovery = cursor.fetchall()

    # Cluster schemes by normalized title prefix (54 chars)
    # This clusters multi-scraper duplicates (e.g. MyScheme, DBT Bharat, NPI)
    clusters = defaultdict(list)
    for row in all_discovery:
        norm = normalize_scheme_name(row["canonical_name"], prefix_len=54)
        clusters[norm].append(row)

    print(f"    Total discovery rows: {len(all_discovery)}")
    multi_clusters = {k: v for k, v in clusters.items() if len(v) > 1}
    print(f"    Multi-record clusters: {len(multi_clusters)}, covering {sum(len(v) for v in multi_clusters.values())} rows")

    canonical_insertions = []
    discovery_mappings = []

    for cluster_key, members in clusters.items():
        # Representative member selection:
        # Prefer member with verified .gov.in URL, or longest canonical_name
        best_member = members[0]
        for m in members:
            m_url = m["official_url"] or ""
            best_url = best_member["official_url"] or ""
            # Score URLs: .gov.in > .nic.in > others
            m_score = 2 if (".gov.in" in m_url or ".nic.in" in m_url) else 1
            best_score = 2 if (".gov.in" in best_url or ".nic.in" in best_url) else 1
            if m_score > best_score:
                best_member = m
            elif m_score == best_score and len(m["canonical_name"]) > len(best_member["canonical_name"]):
                best_member = m

        # Canonical ID generation
        primary_slug = slugify(cluster_key)[:60]
        if not primary_slug:
            primary_slug = slugify(best_member["programme_id"])[:60]
        canonical_id = f"cs_{primary_slug}"

        # Clean metadata
        c_name = best_member["canonical_name"]
        c_category = best_member["category"]
        c_jur = best_member["jurisdiction"]
        central_or_state = "CENTRAL" if c_jur == "CENTRAL" else (best_member["state_or_ut"] or "STATE")
        c_authority = best_member["authority"] or best_member["ministry"] or "Government of India"
        source_count = len(members)
        primary_url = best_member["official_url"]

        canonical_insertions.append((
            canonical_id,
            c_name,
            c_category,
            central_or_state,
            c_authority,
            source_count,
            primary_url
        ))

        for m in members:
            discovery_mappings.append((canonical_id, m["programme_id"]))

    # Insert canonical schemes in bulk
    cursor.executemany("""
    INSERT INTO canonical_schemes (
        canonical_id, canonical_name, category, central_or_state, authority, source_record_count, primary_source_url
    ) VALUES (?, ?, ?, ?, ?, ?, ?);
    """, canonical_insertions)

    # Update canonical_scheme_id on programme_discovery
    cursor.executemany("""
    UPDATE programme_discovery
    SET canonical_scheme_id = ?
    WHERE programme_id = ?;
    """, discovery_mappings)

    conn.commit()
    print(f"    Inserted {len(canonical_insertions)} canonical schemes.")
    print(f"    Mapped {len(discovery_mappings)} discovery rows to canonical schemes.")

    # ---------------------------------------------------------
    # 5. DESCRIPTION & RAG REMEDIATION
    # ---------------------------------------------------------
    print("[5] Segregating pipeline status descriptions and generating provisional summaries...")

    # For the ~3,860 rows matching 'Deterministic%'
    cursor.execute("""
    UPDATE programme_discovery
    SET pipeline_status_text = description,
        description_status = 'STATUS_FLAG_ONLY',
        provisional_summary = '[Provisional Summary based on official metadata] ' || canonical_name || ' is a government initiative administered under ' || COALESCE(ministry, 'Government of India') || ' for ' || COALESCE(state_or_ut, 'All-India') || ' citizens in the ' || category || ' sector.',
        description = '[Provisional Summary based on official metadata] ' || canonical_name || ' is a government initiative administered under ' || COALESCE(ministry, 'Government of India') || ' for ' || COALESCE(state_or_ut, 'All-India') || ' citizens in the ' || category || ' sector.'
    WHERE description LIKE 'Deterministic%';
    """)
    print(f"    Segregated status flag descriptions: {cursor.rowcount} rows")

    # For the 190 schemes with genuine unique descriptions
    cursor.execute("""
    UPDATE programme_discovery
    SET description_status = 'VERIFIED',
        provisional_summary = description
    WHERE description_status != 'STATUS_FLAG_ONLY';
    """)
    print(f"    Verified descriptions flagged: {cursor.rowcount} rows")

    conn.commit()

    # ---------------------------------------------------------
    # 6. ELIGIBILITY ENGINE & VERSION REPAIR
    # ---------------------------------------------------------
    print("[6] Fixing PMJJBY version pointer in schemes...")
    cursor.execute("""
    UPDATE schemes
    SET current_version_number = 44
    WHERE id = 'pm_jeevan_jyoti_bima_v2' OR id LIKE '%pmjjby%' OR canonical_name LIKE '%Jeevan Jyoti%';
    """)
    print(f"    Updated PMJJBY version pointer: {cursor.rowcount} rows")

    print("[7] Normalizing bare strings in eligibility_rules.expected_value to valid JSON strings...")
    cursor.execute("SELECT id, expected_value FROM eligibility_rules;")
    all_rules = cursor.fetchall()

    normalized_rules = []
    for r in all_rules:
        rid = r["id"]
        raw = r["expected_value"]
        if raw is None:
            continue
        try:
            json.loads(raw)
        except Exception:
            # Bare string literal such as female, urban, rural, widowed, street_vendor
            clean_str = raw.strip().strip("'").strip('"')
            json_val = json.dumps(clean_str)
            normalized_rules.append((json_val, rid))

    print(f"    Found {len(normalized_rules)} bare-string rules to normalize.")
    cursor.executemany("""
    UPDATE eligibility_rules
    SET expected_value = ?
    WHERE id = ?;
    """, normalized_rules)
    conn.commit()

    # ---------------------------------------------------------
    # 7. INTEGRITY VERIFICATIONS
    # ---------------------------------------------------------
    print("[8] Running verification checks...")
    cursor.execute("PRAGMA foreign_keys = ON;")

    # Row count preservation
    cursor.execute("SELECT COUNT(*) FROM programme_discovery;")
    total_discovery = cursor.fetchone()[0]
    assert total_discovery == 5742, f"Expected 5742 discovery rows, got {total_discovery}"

    # Commercial count
    cursor.execute("SELECT COUNT(*) FROM programme_discovery WHERE is_commercial = 1;")
    comm_cnt = cursor.fetchone()[0]
    assert comm_cnt == 5, f"Expected 5 commercial rows, got {comm_cnt}"

    # Admin count
    cursor.execute("SELECT COUNT(*) FROM programme_discovery WHERE is_administrative_service = 1;")
    admin_cnt = cursor.fetchone()[0]
    assert admin_cnt == 23, f"Expected 23 admin rows, got {admin_cnt}"

    # Welfare and commercial conflict check
    cursor.execute("SELECT COUNT(*) FROM programme_discovery WHERE is_welfare_scheme = 1 AND is_commercial = 1;")
    comm_conflict = cursor.fetchone()[0]
    assert comm_conflict == 0, f"Found {comm_conflict} commercial rows marked as welfare!"

    # Welfare and admin conflict check
    cursor.execute("SELECT COUNT(*) FROM programme_discovery WHERE is_welfare_scheme = 1 AND is_administrative_service = 1;")
    admin_conflict = cursor.fetchone()[0]
    assert admin_conflict == 0, f"Found {admin_conflict} admin rows marked as welfare!"

    # Canonical FK check
    cursor.execute("""
    SELECT COUNT(*) FROM programme_discovery
    WHERE canonical_scheme_id IS NOT NULL
      AND canonical_scheme_id NOT IN (SELECT canonical_id FROM canonical_schemes);
    """)
    orphaned_canonical = cursor.fetchone()[0]
    assert orphaned_canonical == 0, f"Found {orphaned_canonical} orphaned canonical_scheme_id references!"

    # PMJJBY check
    cursor.execute("""
    SELECT s.id, s.current_version_number, sv.id as vid, COUNT(er.id) as rule_cnt
    FROM schemes s
    JOIN scheme_versions sv ON sv.scheme_id = s.id AND sv.version_number = s.current_version_number
    JOIN eligibility_rules er ON er.scheme_version_id = sv.id
    WHERE s.id = 'pm_jeevan_jyoti_bima_v2'
    GROUP BY s.id;
    """)
    pmjjby_row = cursor.fetchone()
    assert pmjjby_row is not None, "PMJJBY join with version 44 failed!"
    assert pmjjby_row["current_version_number"] == 44, f"PMJJBY version is {pmjjby_row['current_version_number']}"
    assert pmjjby_row["rule_cnt"] > 0, f"PMJJBY version 44 has 0 rules!"

    # JSON validity check on eligibility_rules
    cursor.execute("SELECT id, expected_value FROM eligibility_rules WHERE expected_value IS NOT NULL;")
    rules_check = cursor.fetchall()
    failing_json = []
    for r in rules_check:
        try:
            json.loads(r["expected_value"])
        except Exception as e:
            failing_json.append((r["id"], r["expected_value"], str(e)))
    assert len(failing_json) == 0, f"Found {len(failing_json)} rules failing json.loads: {failing_json}"

    # Boilerplate tokens in provisional_summary check
    cursor.execute("""
    SELECT programme_id, provisional_summary
    FROM programme_discovery
    WHERE description_status = 'STATUS_FLAG_ONLY';
    """)
    provisional_rows = cursor.fetchall()
    for pr in provisional_rows:
        psum = pr["provisional_summary"]
        for token in ["STATUS_FLAG_ONLY", "DISCOVERY_ONLY", "PIPELINE_STATUS"]:
            assert token not in psum, f"Boilerplate token {token} found in {pr['programme_id']}"

    print("[SUCCESS] All database remediations applied and verified successfully!")
    conn.close()


if __name__ == "__main__":
    remediate_database(DB_PATH)
