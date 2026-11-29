import sqlite3
import datetime
from up_schemes_spec import UP_SCHEMES_DATA

NOW = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")

def generate_batches():
    batches = []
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

        stmts = []

        # 0. canonical_schemes (satisfies FK in programme_discovery)
        stmts.append(f"""
            INSERT OR REPLACE INTO canonical_schemes (canonical_id, canonical_name, category, central_or_state, authority, jurisdiction)
            VALUES ('{pid}', '{cname}', '{cat}', 'state', '{auth}', 'STATE');
        """.strip())

        # 1. schemes table
        stmts.append(f"""
            INSERT OR REPLACE INTO schemes (
                id, canonical_name, authority_id, category_id, scheme_level,
                programme_kind, status, is_active, current_version_number,
                popularity_score, created_at, updated_at, applicant_type,
                beneficiary_type, audience_type, lifecycle_status
            ) VALUES ('{pid}', '{cname}', '{auth_id}', '{cat_id}', 'state', 'DIRECT_BENEFIT', 'ACTIVE', 1, 1, 95.0, '{NOW}', '{NOW}', 'CITIZEN', '{btype}', 'INDIVIDUAL', 'ACTIVE');
        """.strip())

        # 2. scheme_versions
        stmts.append(f"""
            INSERT OR REPLACE INTO scheme_versions (
                id, scheme_id, version_number, status, summary, description,
                application_url, source_url, applicant_type, beneficiary_type,
                verification_status
            ) VALUES ('{vid}', '{pid}', 1, 'ACTIVE', '{desc}', '{desc}', '{url}', '{url}', 'individual', '{btype}', 'STATUTORY_VERIFIED');
        """.strip())

        # 3. Clean child tables
        stmts.append(f"DELETE FROM eligibility_rules WHERE scheme_version_id = '{vid}';")
        stmts.append(f"DELETE FROM benefits WHERE scheme_version_id = '{vid}';")
        stmts.append(f"DELETE FROM document_requirements WHERE scheme_version_id = '{vid}';")

        # 4. Rules
        for idx, rule in enumerate(scheme["rules"], 1):
            rid = f"rule_{pid}_{idx}"
            frag = rule[3].replace("'", "''")
            expr = rule[4].replace("'", "''")
            stmts.append(f"""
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
            stmts.append(f"""
                INSERT INTO benefits (id, scheme_version_id, benefit_type, amount_type, fixed_amount, min_amount, max_amount, percentage, frequency, description, verification_status)
                VALUES ('{bid}', '{vid}', '{ben[0]}', '{ben[1]}', {fixed}, {min_a}, {max_a}, NULL, '{ben[6]}', '{bdesc}', 'STATUTORY_VERIFIED');
            """.strip())

        # 6. Documents
        for idx, doc in enumerate(scheme["documents"], 1):
            did = f"doc_{pid}_{idx}"
            dtype = doc[0].replace("'", "''")
            stmts.append(f"""
                INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category)
                VALUES ('{did}', '{vid}', '{dtype}', {doc[1]}, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
            """.strip())

        # 7. programme_discovery
        stmts.append(f"""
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
        stmts.append(f"DELETE FROM unverified_programmes_archive WHERE programme_id = '{pid}';")

        batch_sql = "\n".join(stmts)
        batches.append({"id": pid, "name": scheme["canonical_name"], "sql": batch_sql})

    with open("scripts/up_d1_all_batches.json", "w", encoding="utf-8") as f:
        json.dump(batches, f)
    print(f"Generated {len(batches)} batches in scripts/up_d1_all_batches.json")

import json
generate_batches()
