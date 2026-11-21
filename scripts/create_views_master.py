import sqlite3

conn = sqlite3.connect('data/civix.db')
cur = conn.cursor()

views = [
    """
    CREATE VIEW IF NOT EXISTS citizen_welfare_catalog AS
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
        is_administrative_service
    FROM programme_discovery
    WHERE classification_type = 'CITIZEN_WELFARE'
      AND is_welfare_scheme = 1
      AND is_commercial = 0
      AND is_administrative_service = 0;
    """,
    """
    CREATE VIEW IF NOT EXISTS employer_programmes_catalog AS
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
        canonical_scheme_id,
        classification_type,
        eligibility_status
    FROM programme_discovery
    WHERE classification_type = 'EMPLOYER_PROGRAMME'
       OR eligibility_status = 'EMPLOYER_ONLY';
    """,
    """
    CREATE VIEW IF NOT EXISTS institutional_grants_catalog AS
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
        canonical_scheme_id,
        classification_type,
        eligibility_status
    FROM programme_discovery
    WHERE classification_type = 'INSTITUTIONAL_GRANT'
       OR eligibility_status = 'INSTITUTIONAL_ONLY';
    """
]

for v in views:
    cur.execute(v)

conn.commit()
print("Catalog views created in data/civix.db")

for vname in ['citizen_welfare_catalog', 'employer_programmes_catalog', 'institutional_grants_catalog']:
    cur.execute(f"SELECT count(*) FROM {vname}")
    print(f"  {vname}: {cur.fetchone()[0]} rows")

conn.close()
