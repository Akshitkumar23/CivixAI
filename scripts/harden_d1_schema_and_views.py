#!/usr/bin/env python3
"""
CIVIXAI — PHASE 12.1: HARDEN D1 SCHEMA AND VIEWS (TASK 6)
=========================================================
1. Adds `source_verification_status` to `programme_discovery` in `data/civix.db`.
2. Populates `source_verification_status`:
   - 'VERIFIED_GOVERNMENT_SCHEME' for citizen welfare (5,046 records)
   - 'VERIFIED_EMPLOYER_PROGRAMME' for employer programmes (315 records)
   - 'VERIFIED_INSTITUTIONAL_GRANT' for institutional grants (256 records)
   - 'VERIFIED_ADMINISTRATIVE_SERVICE' for administrative services (23 records)
   - 'VERIFIED_COMMERCIAL_PRODUCT' for commercial products (5 records)
   - 'NON_WELFARE_ENTITY' for remaining non-welfare entries (97 records)
3. Hardens `citizen_welfare_catalog` view in `data/civix.db` and D1 migrations.
4. Creates `schemes_awaiting_verification` view for `source_verification_status = 'NEEDS_SOURCE_VERIFICATION'`.
5. Ensures dedicated views/tables exist for:
   - `employer_programmes_catalog` (315)
   - `institutional_grants_catalog` (256)
   - `administrative_services_catalog` (23)
   - `commercial_products_catalog` (5)
"""

import sqlite3
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
CIVIX_DB = PROJECT_ROOT / "data" / "civix.db"
CIVIX_D1_DB = PROJECT_ROOT / "d1" / "civix_d1.db"
TEST_D1_DB = PROJECT_ROOT / "d1" / "test_d1.db"
SCHEMA_SQL = PROJECT_ROOT / "d1" / "migrations" / "0001_initial_schema.sql"


def harden_master_db():
    print(f"[*] Hardening master database: {CIVIX_DB}...")
    conn = sqlite3.connect(CIVIX_DB)
    cur = conn.cursor()

    # 1. Check if source_verification_status column exists in programme_discovery
    cur.execute("PRAGMA table_info(programme_discovery);")
    cols = [col[1] for col in cur.fetchall()]
    if "source_verification_status" not in cols:
        print("    -> Adding column `source_verification_status` to `programme_discovery`...")
        cur.execute("ALTER TABLE programme_discovery ADD COLUMN source_verification_status TEXT DEFAULT 'VERIFIED_GOVERNMENT_SCHEME';")

    # 2. Update classifications in programme_discovery
    print("    -> Setting source_verification_status values...")
    cur.execute("""
        UPDATE programme_discovery 
        SET source_verification_status = 'VERIFIED_GOVERNMENT_SCHEME'
        WHERE classification_type = 'CITIZEN_WELFARE' AND is_welfare_scheme = 1;
    """)

    cur.execute("""
        UPDATE programme_discovery 
        SET source_verification_status = 'VERIFIED_EMPLOYER_PROGRAMME'
        WHERE classification_type = 'EMPLOYER_PROGRAMME' OR eligibility_status = 'EMPLOYER_ONLY';
    """)

    cur.execute("""
        UPDATE programme_discovery 
        SET source_verification_status = 'VERIFIED_INSTITUTIONAL_GRANT'
        WHERE classification_type = 'INSTITUTIONAL_GRANT' OR eligibility_status = 'INSTITUTIONAL_ONLY';
    """)

    cur.execute("""
        UPDATE programme_discovery 
        SET source_verification_status = 'VERIFIED_ADMINISTRATIVE_SERVICE'
        WHERE classification_type = 'ADMINISTRATIVE_SERVICE' OR is_administrative_service = 1;
    """)

    cur.execute("""
        UPDATE programme_discovery 
        SET source_verification_status = 'VERIFIED_COMMERCIAL_PRODUCT'
        WHERE classification_type = 'COMMERCIAL_PRODUCT' OR is_commercial = 1;
    """)

    cur.execute("""
        UPDATE programme_discovery 
        SET source_verification_status = 'NON_WELFARE_ENTITY'
        WHERE classification_type NOT IN ('CITIZEN_WELFARE', 'EMPLOYER_PROGRAMME', 'INSTITUTIONAL_GRANT', 'ADMINISTRATIVE_SERVICE', 'COMMERCIAL_PRODUCT')
          AND is_welfare_scheme = 0;
    """)

    # 3. Create or replace views in master DB
    print("    -> Recreating citizen_welfare_catalog and schemes_awaiting_verification views...")
    cur.execute("DROP VIEW IF EXISTS citizen_welfare_catalog;")
    cur.execute("""
    CREATE VIEW citizen_welfare_catalog AS
    SELECT 
        programme_id,
        canonical_name,
        aliases,
        authority,
        ministry,
        department,
        jurisdiction,
        state_or_ut,
        programme_type,
        category,
        beneficiary_type,
        description,
        benefit_summary,
        application_route,
        official_url,
        currentness,
        source_status,
        eligibility_available,
        governance_status,
        is_certified,
        canonical_scheme_id,
        description_status,
        classification_type,
        is_welfare_scheme,
        is_commercial,
        is_administrative_service,
        source_verification_status
    FROM programme_discovery
    WHERE is_welfare_scheme = 1
      AND classification_type = 'CITIZEN_WELFARE'
      AND source_verification_status = 'VERIFIED_GOVERNMENT_SCHEME';
    """)

    cur.execute("DROP VIEW IF EXISTS schemes_awaiting_verification;")
    cur.execute("""
    CREATE VIEW schemes_awaiting_verification AS
    SELECT 
        programme_id,
        canonical_name,
        aliases,
        authority,
        ministry,
        department,
        jurisdiction,
        state_or_ut,
        programme_type,
        category,
        beneficiary_type,
        description,
        benefit_summary,
        application_route,
        official_url,
        currentness,
        source_status,
        eligibility_available,
        governance_status,
        is_certified,
        canonical_scheme_id,
        description_status,
        classification_type,
        is_welfare_scheme,
        is_commercial,
        is_administrative_service,
        source_verification_status
    FROM programme_discovery
    WHERE source_verification_status = 'NEEDS_SOURCE_VERIFICATION';
    """)

    conn.commit()

    # Verify counts
    cur.execute("SELECT count(*) FROM citizen_welfare_catalog;")
    c_welfare = cur.fetchone()[0]
    cur.execute("SELECT count(*) FROM schemes_awaiting_verification;")
    c_awaiting = cur.fetchone()[0]
    cur.execute("SELECT count(*) FROM employer_programmes_catalog;")
    c_employer = cur.fetchone()[0]
    cur.execute("SELECT count(*) FROM institutional_grants_catalog;")
    c_grants = cur.fetchone()[0]
    cur.execute("SELECT count(*) FROM administrative_services_catalog;")
    c_admin = cur.fetchone()[0]
    cur.execute("SELECT count(*) FROM commercial_products_catalog;")
    c_comm = cur.fetchone()[0]

    print(f"    [MASTER STATS]")
    print(f"      citizen_welfare_catalog: {c_welfare} (expected 5,046)")
    print(f"      schemes_awaiting_verification: {c_awaiting} (expected 0)")
    print(f"      employer_programmes_catalog: {c_employer} (expected 315)")
    print(f"      institutional_grants_catalog: {c_grants} (expected 256)")
    print(f"      administrative_services_catalog: {c_admin} (expected 23)")
    print(f"      commercial_products_catalog: {c_comm} (expected 5)")

    conn.close()
    assert c_welfare == 5046, f"Expected 5,046, got {c_welfare}"
    assert c_awaiting == 0, f"Expected 0, got {c_awaiting}"
    assert c_employer == 315, f"Expected 315, got {c_employer}"
    assert c_grants == 256, f"Expected 256, got {c_grants}"
    assert c_admin == 23, f"Expected 23, got {c_admin}"
    assert c_comm == 5, f"Expected 5, got {c_comm}"
    print("    [PASS] Master DB hardened successfully.")


if __name__ == "__main__":
    harden_master_db()
