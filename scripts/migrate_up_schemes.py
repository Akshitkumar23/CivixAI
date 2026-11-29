import sqlite3
import datetime
import uuid
from up_schemes_spec import UP_SCHEMES_DATA

NOW = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")

def apply_to_db(db_path, is_d1=False):
    print(f"\n--- Migrating UP Schemes to {db_path} ---")
    conn = sqlite3.connect(db_path)
    cur = conn.cursor()

    for scheme in UP_SCHEMES_DATA:
        pid = scheme["id"]
        cname = scheme["canonical_name"]
        print(f"Processing: {cname} ({pid})")

        auth_id = f"auth_up_{scheme['department'].lower().replace(' ', '_').replace('/', '_')}"
        cat_id = f"cat_{scheme['category'].lower().replace(' ', '_').replace('&', 'and')}"

        if not is_d1:
            cur.execute("""
                INSERT OR IGNORE INTO authorities (id, name, level, state, portal_url, created_at)
                VALUES (?, ?, 'STATE', 'Uttar Pradesh', ?, ?)
            """, (auth_id, scheme["authority"], scheme["official_url"], NOW))

            cur.execute("""
                INSERT OR IGNORE INTO categories (id, name, slug, description)
                VALUES (?, ?, ?, ?)
            """, (cat_id, scheme["category"], cat_id, f"{scheme['category']} public schemes"))

        # 2. Insert into schemes
        cur.execute("""
            INSERT OR REPLACE INTO schemes (
                id, canonical_name, authority_id, category_id, scheme_level,
                programme_kind, status, is_active, current_version_number,
                popularity_score, created_at, updated_at, applicant_type,
                beneficiary_type, audience_type, lifecycle_status
            ) VALUES (?, ?, ?, ?, 'state', 'DIRECT_BENEFIT', 'ACTIVE', 1, 1, 95.0, ?, ?, 'CITIZEN', ?, 'INDIVIDUAL', 'ACTIVE')
        """, (pid, cname, auth_id, cat_id, NOW, NOW, scheme["beneficiary_type"]))

        # 3. Insert into scheme_versions
        vid = f"sv_{pid}_v1"
        cur.execute("""
            INSERT OR REPLACE INTO scheme_versions (
                id, scheme_id, version_number, status, summary, description,
                application_url, source_url, applicant_type, beneficiary_type,
                verification_status
            ) VALUES (?, ?, 1, 'ACTIVE', ?, ?, ?, ?, 'individual', ?, 'STATUTORY_VERIFIED')
        """, (vid, pid, scheme["description"], scheme["description"], scheme["official_url"], scheme["official_url"], scheme["beneficiary_type"]))

        # 4. Delete existing rules, benefits, docs for this version
        cur.execute("DELETE FROM eligibility_rules WHERE scheme_version_id = ?", (vid,))
        cur.execute("DELETE FROM benefits WHERE scheme_version_id = ?", (vid,))
        cur.execute("DELETE FROM document_requirements WHERE scheme_version_id = ?", (vid,))

        # 5. Insert eligibility_rules
        for idx, rule in enumerate(scheme["rules"], 1):
            rid = f"rule_{pid}_{idx}"
            cur.execute("""
                INSERT INTO eligibility_rules (
                    id, scheme_version_id, rule_group, fact_key, operator,
                    expected_value, mandatory, reason_code, source_fragment, rule_expression,
                    verification_status, scope, rule_scope
                ) VALUES (?, ?, 'statutory', ?, ?, ?, 1, 'STATUTORY_CRITERIA', ?, ?, 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility')
            """, (rid, vid, rule[0], rule[1], rule[2], rule[3], rule[4]))

        # 6. Insert benefits
        for idx, ben in enumerate(scheme["benefits"], 1):
            bid = f"ben_{pid}_{idx}"
            cur.execute("""
                INSERT INTO benefits (
                    id, scheme_version_id, benefit_type, amount_type, fixed_amount,
                    min_amount, max_amount, percentage, frequency, description,
                    verification_status
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'STATUTORY_VERIFIED')
            """, (bid, vid, ben[0], ben[1], ben[2], ben[3], ben[4], ben[5], ben[6], ben[7]))

        # 7. Insert document_requirements
        for idx, doc in enumerate(scheme["documents"], 1):
            did = f"doc_{pid}_{idx}"
            cur.execute("""
                INSERT INTO document_requirements (
                    id, scheme_version_id, document_type, is_mandatory,
                    verification_status, requirement_stage, requirement_category
                ) VALUES (?, ?, ?, ?, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory')
            """, (did, vid, doc[0], doc[1]))

        # 8. Upsert into programme_discovery
        cur.execute("""
            INSERT OR REPLACE INTO programme_discovery (
                programme_id, canonical_name, authority, ministry, department,
                jurisdiction, state_or_ut, programme_type, category,
                beneficiary_type, description, benefit_summary, application_route,
                official_url, currentness, source_status, eligibility_available,
                eligibility_status, is_certified, applicability, classification_type,
                is_welfare_scheme, is_commercial, is_administrative_service,
                canonical_scheme_id, description_status, provisional_summary,
                created_at, updated_at
            ) VALUES (
                ?, ?, ?, ?, ?,
                'STATE', 'Uttar Pradesh', ?, ?,
                ?, ?, ?, ?,
                ?, 'ACTIVE', 'SOURCE_VERIFIED', 1,
                'ELIGIBILITY_READY', 1, 'CITIZEN', 'CITIZEN_WELFARE',
                1, 0, 0,
                ?, 'OFFICIAL_VERIFIED', NULL,
                ?, ?
            )
        """, (
            pid, cname, scheme["authority"], scheme["ministry"], scheme["department"],
            scheme["programme_type"], scheme["category"],
            scheme["beneficiary_type"], scheme["description"], scheme["benefit_summary"], scheme["application_route"],
            scheme["official_url"], pid, NOW, NOW
        ))

        # 9. Remove from unverified_programmes_archive if present
        cur.execute("DELETE FROM unverified_programmes_archive WHERE programme_id = ?", (pid,))

    conn.commit()
    
    # Check counts
    total_disc = cur.execute("SELECT COUNT(*) FROM programme_discovery").fetchone()[0]
    total_schemes = cur.execute("SELECT COUNT(*) FROM schemes WHERE is_active = 1").fetchone()[0]
    up_disc = cur.execute("SELECT COUNT(*) FROM programme_discovery WHERE state_or_ut = 'Uttar Pradesh'").fetchone()[0]
    central_disc = cur.execute("SELECT COUNT(*) FROM programme_discovery WHERE jurisdiction = 'CENTRAL'").fetchone()[0]
    
    print(f"Result for {db_path}:")
    print(f"  Total active schemes in schemes table: {total_schemes}")
    print(f"  Total programmes in programme_discovery: {total_disc}")
    print(f"  Central programmes: {central_disc}")
    print(f"  Uttar Pradesh programmes: {up_disc}")
    conn.close()

# Apply to local DBs
apply_to_db("data/civix.db", is_d1=False)
apply_to_db("d1/civix_d1.db", is_d1=True)

# Generate SQL statements for Remote Cloudflare D1
def generate_remote_d1_sql():
    statements = []
    for scheme in UP_SCHEMES_DATA:
        pid = scheme["id"]
        cname = scheme["canonical_name"].replace("'", "''")
        auth = scheme["authority"].replace("'", "''")
        ministry = scheme["ministry"].replace("'", "''")
        dept = scheme["department"].replace("'", "''")
        desc = scheme["description"].replace("'", "''")
        bensum = scheme["benefit_summary"].replace("'", "''")
        route = scheme["application_route"].replace("'", "''")
        url = scheme["official_url"]
        ptype = scheme["programme_type"]
        cat = scheme["category"]
        btype = scheme["beneficiary_type"]
        vid = f"sv_{pid}_v1"
        auth_id = f"auth_up_{dept.lower().replace(' ', '_').replace('/', '_')}"
        cat_id = f"cat_{cat.lower().replace(' ', '_').replace('&', 'and')}"

        # 1. schemes table
        statements.append(f"""
            INSERT OR REPLACE INTO schemes (
                id, canonical_name, authority_id, category_id, scheme_level,
                programme_kind, status, is_active, current_version_number,
                popularity_score, created_at, updated_at, applicant_type,
                beneficiary_type, audience_type, lifecycle_status
            ) VALUES ('{pid}', '{cname}', '{auth_id}', '{cat_id}', 'state', 'DIRECT_BENEFIT', 'ACTIVE', 1, 1, 95.0, '{NOW}', '{NOW}', 'CITIZEN', '{btype}', 'INDIVIDUAL', 'ACTIVE');
        """.strip())

        # 2. scheme_versions
        statements.append(f"""
            INSERT OR REPLACE INTO scheme_versions (
                id, scheme_id, version_number, status, summary, description,
                application_url, source_url, applicant_type, beneficiary_type,
                verification_status
            ) VALUES ('{vid}', '{pid}', 1, 'ACTIVE', '{desc}', '{desc}', '{url}', '{url}', 'individual', '{btype}', 'STATUTORY_VERIFIED');
        """.strip())

        # 3. Delete existing rules/benefits/docs
        statements.append(f"DELETE FROM eligibility_rules WHERE scheme_version_id = '{vid}';")
        statements.append(f"DELETE FROM benefits WHERE scheme_version_id = '{vid}';")
        statements.append(f"DELETE FROM document_requirements WHERE scheme_version_id = '{vid}';")

        # 4. Rules
        for idx, rule in enumerate(scheme["rules"], 1):
            rid = f"rule_{pid}_{idx}"
            frag = rule[3].replace("'", "''")
            expr = rule[4].replace("'", "''")
            statements.append(f"""
                INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope)
                VALUES ('{rid}', '{vid}', 'statutory', '{rule[0]}', '{rule[1]}', '{rule[2]}', 1, 'STATUTORY_CRITERIA', '{frag}', '{expr}', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
            """.strip())

        # 5. Benefits
        for idx, ben in enumerate(scheme["benefits"], 1):
            bid = f"ben_{pid}_{idx}"
            bdesc = ben[7].replace("'", "''")
            fixed = str(ben[2]) if ben[2] is not None else "NULL"
            min_a = str(ben[3]) if ben[3] is not None else "NULL"
            max_a = str(ben[4]) if ben[4] is not None else "NULL"
            statements.append(f"""
                INSERT INTO benefits (id, scheme_version_id, benefit_type, amount_type, fixed_amount, min_amount, max_amount, percentage, frequency, description, verification_status)
                VALUES ('{bid}', '{vid}', '{ben[0]}', '{ben[1]}', {fixed}, {min_a}, {max_a}, NULL, '{ben[6]}', '{bdesc}', 'STATUTORY_VERIFIED');
            """.strip())

        # 6. Documents
        for idx, doc in enumerate(scheme["documents"], 1):
            did = f"doc_{pid}_{idx}"
            dtype = doc[0].replace("'", "''")
            statements.append(f"""
                INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category)
                VALUES ('{did}', '{vid}', '{dtype}', {doc[1]}, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
            """.strip())

        # 7. programme_discovery
        statements.append(f"""
            INSERT OR REPLACE INTO programme_discovery (
                programme_id, canonical_name, authority, ministry, department,
                jurisdiction, state_or_ut, programme_type, category,
                beneficiary_type, description, benefit_summary, application_route,
                official_url, currentness, source_status, eligibility_available,
                eligibility_status, is_certified, applicability, classification_type,
                is_welfare_scheme, is_commercial, is_administrative_service,
                canonical_scheme_id, description_status, provisional_summary,
                created_at, updated_at
            ) VALUES (
                '{pid}', '{cname}', '{auth}', '{ministry}', '{dept}',
                'STATE', 'Uttar Pradesh', '{ptype}', '{cat}',
                '{btype}', '{desc}', '{bensum}', '{route}',
                '{url}', 'ACTIVE', 'SOURCE_VERIFIED', 1,
                'ELIGIBILITY_READY', 1, 'CITIZEN', 'CITIZEN_WELFARE',
                1, 0, 0,
                '{pid}', 'OFFICIAL_VERIFIED', NULL,
                '{NOW}', '{NOW}'
            );
        """.strip())

        # 8. unverified_programmes_archive deletion
        statements.append(f"DELETE FROM unverified_programmes_archive WHERE programme_id = '{pid}';")

    with open("scripts/remote_d1_up_migration.sql", "w", encoding="utf-8") as f:
        f.write("\n".join(statements))
    print(f"\nGenerated remote D1 SQL migration: scripts/remote_d1_up_migration.sql ({len(statements)} statements)")

generate_remote_d1_sql()
