import json
import re
from pathlib import Path
import sys
sys.path.append('scripts')
from migrate_expanded_up_schemes import EXPANDED_UP_SCHEMES

def sql_escape(s):
    if s is None:
        return 'NULL'
    return s.replace("'", "''")

def generate():
    batches = []
    all_stmts = []

    for item in EXPANDED_UP_SCHEMES:
        sid = item['id']
        cname = sql_escape(item['canonical_name'])
        auth = sql_escape(item['authority'])
        ministry = sql_escape(item['ministry'])
        dept = sql_escape(item['department'])
        cat = sql_escape(item['category'])
        ptype = sql_escape(item['programme_type'])
        btype = sql_escape(item['beneficiary_type'])
        url = sql_escape(item['official_url'])
        desc = sql_escape(item['description'])
        bensum = sql_escape(item['benefit_summary'])
        route = sql_escape(item['application_route'])
        vid = f"sv_{sid}_v1"

        dept_clean = re.sub(r'[^a-zA-Z0-9]+', '_', item['department'].lower()).strip('_')
        cat_clean = re.sub(r'[^a-zA-Z0-9]+', '_', item['category'].lower()).strip('_')
        auth_id = f"auth_up_{dept_clean}"[:36]
        cat_id = f"cat_{cat_clean}"[:36]

        stmts = []

        # 1. canonical_schemes (only remote D1 columns: canonical_id, canonical_name, category, central_or_state, authority, jurisdiction)
        stmts.append(
            f"INSERT OR REPLACE INTO canonical_schemes (canonical_id, canonical_name, category, central_or_state, authority, jurisdiction) "
            f"VALUES ('{sid}', '{cname}', '{cat}', 'state', '{auth}', 'STATE');"
        )

        # 2. schemes
        stmts.append(
            f"INSERT OR REPLACE INTO schemes (id, canonical_name, authority_id, category_id, scheme_level, programme_kind, status, is_active, current_version_number, popularity_score, created_at, updated_at, applicant_type, beneficiary_type, audience_type, lifecycle_status) "
            f"VALUES ('{sid}', '{cname}', '{auth_id}', '{cat_id}', 'state', 'DIRECT_BENEFIT', 'ACTIVE', 1, 1, 90.0, datetime('now'), datetime('now'), 'CITIZEN', '{btype}', 'INDIVIDUAL', 'ACTIVE');"
        )

        # 3. scheme_versions
        stmts.append(
            f"INSERT OR REPLACE INTO scheme_versions (id, scheme_id, version_number, status, summary, description, application_url, source_url, verification_status, applicant_type, beneficiary_type, audience_type, semantic_review_status, currentness_status, completeness_status, allow_institutional) "
            f"VALUES ('{vid}', '{sid}', 1, 'ACTIVE', '{desc}', '{desc}', '{url}', '{url}', 'STATUTORY_VERIFIED', 'individual', '{btype}', 'DIRECT_CITIZEN_BENEFIT', 'not_reviewed', 'unknown', 'incomplete', 0);"
        )

        # 4. eligibility_rules
        stmts.append(f"DELETE FROM eligibility_rules WHERE scheme_version_id = '{vid}';")
        for idx, rule in enumerate(item['rules']):
            fkey, op, val, frag, expr = rule
            rid = f"rule_{sid}_{idx+1}"
            esc_frag = sql_escape(frag)
            esc_expr = sql_escape(expr)
            stmts.append(
                f"INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) "
                f"VALUES ('{rid}', '{vid}', 'statutory', '{fkey}', '{op}', '{val}', 1, 'STATUTORY_CRITERIA', '{esc_frag}', '{esc_expr}', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');"
            )

        # 5. benefits
        stmts.append(f"DELETE FROM benefits WHERE scheme_version_id = '{vid}';")
        for idx, ben in enumerate(item['benefits']):
            btype_b, ctype_b, famt, min_a, max_a, formula, freq, bdesc = ben
            bid = f"ben_{sid}_{idx+1}"
            esc_bdesc = sql_escape(bdesc)
            famt_str = str(famt) if famt is not None else 'NULL'
            min_str = str(min_a) if min_a is not None else 'NULL'
            max_str = str(max_a) if max_a is not None else 'NULL'
            stmts.append(
                f"INSERT INTO benefits (id, scheme_version_id, benefit_type, amount_type, fixed_amount, min_amount, max_amount, percentage, frequency, description, verification_status, tranche_number, benefit_version) "
                f"VALUES ('{bid}', '{vid}', '{btype_b}', '{ctype_b}', {famt_str}, {min_str}, {max_str}, NULL, '{freq}', '{esc_bdesc}', 'STATUTORY_VERIFIED', 1, '1.0.0');"
            )

        # 6. document_requirements
        stmts.append(f"DELETE FROM document_requirements WHERE scheme_version_id = '{vid}';")
        for idx, doc in enumerate(item['documents']):
            dtype, is_mand = doc
            did = f"doc_{sid}_{idx+1}"
            esc_dtype = sql_escape(dtype)
            stmts.append(
                f"INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) "
                f"VALUES ('{did}', '{vid}', '{esc_dtype}', {is_mand}, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');"
            )

        # 7. remove from unverified archive
        stmts.append(f"DELETE FROM unverified_programmes_archive WHERE programme_id = '{sid}';")

        # 8. programme_discovery (exactly 34 columns present in remote D1)
        aliases_json = sql_escape(json.dumps([item['canonical_name']]))
        source_rec_json = sql_escape(json.dumps([sid]))
        lineage_json = sql_escape(json.dumps({'source': 'OFFICIAL_UP_GOV'}))
        stmts.append(
            f"INSERT OR REPLACE INTO programme_discovery ("
            f"programme_id, canonical_name, aliases, authority, ministry, department, "
            f"jurisdiction, state_or_ut, programme_type, category, beneficiary_type, "
            f"description, benefit_summary, application_route, official_url, "
            f"currentness, source_status, eligibility_available, governance_status, "
            f"is_certified, source_records, lineage, created_at, updated_at, "
            f"eligibility_status, applicability, classification_type, is_welfare_scheme, "
            f"is_commercial, is_administrative_service, canonical_scheme_id, "
            f"description_status, pipeline_status_text, provisional_summary"
            f") VALUES ("
            f"'{sid}', '{cname}', '{aliases_json}', '{auth}', '{ministry}', '{dept}', "
            f"'STATE', 'Uttar Pradesh', '{ptype}', '{cat}', '{btype}', "
            f"'{desc}', '{bensum}', '{route}', '{url}', "
            f"'ACTIVE', 'SOURCE_VERIFIED', 1, 'CERTIFIED_PUBLISHED', "
            f"1, '{source_rec_json}', '{lineage_json}', datetime('now'), datetime('now'), "
            f"'ELIGIBILITY_READY', 'CITIZEN', 'WELFARE_SCHEME', 1, "
            f"0, 0, '{sid}', "
            f"'OFFICIAL_VERIFIED', 'AUTHENTIC_OFFICIAL_METADATA', NULL"
            f");"
        )

        all_stmts.extend(stmts)

    # Write complete migration file
    complete_sql = '\n'.join(all_stmts)
    with open('d1/migrations/0003_expanded_up_pilot_24_schemes.sql', 'w', encoding='utf-8') as f:
        f.write(complete_sql)
    print(f"Wrote d1/migrations/0003_expanded_up_pilot_24_schemes.sql ({len(all_stmts)} statements, {len(complete_sql)} bytes)")

    # Split into 6 batches (3 schemes each)
    for b_idx in range(6):
        batch_schemes = EXPANDED_UP_SCHEMES[b_idx*3 : (b_idx+1)*3]
        batch_stmts = []
        for s in batch_schemes:
            sid = s['id']
            s_stmts = [st for st in all_stmts if sid in st]
            batch_stmts.extend(s_stmts)

        b_sql = '\n'.join(batch_stmts)
        batch_file = f"d1/b_{b_idx+1}.sql"
        with open(batch_file, 'w', encoding='utf-8') as f:
            f.write(b_sql)

        # Also write JS runner
        js_code = (
            "async () => {\n"
            f"  const sql = {json.dumps(b_sql)};\n"
            "  const res = await cloudflare.request({\n"
            "    method: 'POST',\n"
            "    path: `/accounts/${accountId}/d1/database/c4cacfb5-bbca-40e6-8262-02aaa6516805/query`,\n"
            "    body: { sql }\n"
            "  });\n"
            "  return {\n"
            "    success: res.success,\n"
            "    statements_executed: res.result?.length,\n"
            "    first_status: res.result?.[0]?.success,\n"
            "    last_status: res.result?.[res.result?.length - 1]?.success\n"
            "  };\n"
            "}\n"
        )
        js_file = f"d1/run_b{b_idx+1}.js"
        with open(js_file, 'w', encoding='utf-8') as f:
            f.write(js_code)
        print(f"Batch {b_idx+1}: {len(batch_stmts)} statements for {[s['id'] for s in batch_schemes]} -> {batch_file}")

if __name__ == '__main__':
    generate()
