#!/usr/bin/env python3
"""
CIVIXAI — PHASE 12: DATA PURIFICATION & CANONICAL DEDUPLICATION SPECIALIST
==========================================================================
Executes complete forensic audit, deduplication, state/UT attribution,
and entity segregation on data/civix.db.

OBJECTIVES:
1. Forensic audit and re-clustering of 237 duplicate clusters (source_record_count > 1).
   - Fix over-collapsed clusters caused by aggressive title truncation and paren stripping.
   - Prevent state implementations from being collapsed into Central schemes.
   - Prevent schemes across different states or distinct state BOCW boards from merging.
   - Accurately cluster true multi-scraper duplicates (e.g. MyScheme, DBT Bharat, NPI).
   - Document source links cleanly in source_records JSON.
2. Resolve 295 unspecified State/UT records:
   - Accurately attribute all records to their 28 Indian States, 8 UTs, or Central.
   - Verify all 28 States and 8 UTs have genuine schemes.
   - Ensure 0 unspecified records remain.
3. Separation of non-welfare entities:
   - 5 Commercial Products
   - 23 Administrative Services
   - 6 Scraped Artifacts
   - 8 Open Government Data
   - 14 Informational Pages
   - 21 Departmental Programmes
   - 315 Employer-only programmes
   - 256 Institutional grants
   - 48 Implementation components
   - Populate dedicated catalog tables:
     * employer_programmes_catalog
     * institutional_grants_catalog
     * administrative_services_catalog
     * commercial_products_catalog
4. Verification & Validation:
   - Print exact SQL counts and evidence proving 0 unspecified records, 0 cross-contamination,
     and full non-destructive preservation of all 5,742 discovery records.
"""

import os
import sys
import re
import json
import sqlite3
import unicodedata
from pathlib import Path
from collections import defaultdict, Counter

PROJECT_ROOT = Path(__file__).resolve().parent.parent
DB_PATH = PROJECT_ROOT / "data" / "civix.db"
BACKUP_PATH = PROJECT_ROOT / "data" / "civix_pre_purification_phase12.db"
MYSCHEME_773_PATH = PROJECT_ROOT / "data" / "snapshots" / "myscheme_773_raw.json"

INDIAN_STATES = [
    'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
    'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
    'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
    'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
    'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'
]

INDIAN_UTS = [
    'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu',
    'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'
]

STATE_CODE_MAP = {
    'ap': 'Andhra Pradesh', 'ar': 'Arunachal Pradesh', 'as': 'Assam', 'br': 'Bihar',
    'cg': 'Chhattisgarh', 'ga': 'Goa', 'gj': 'Gujarat', 'hr': 'Haryana',
    'hp': 'Himachal Pradesh', 'jh': 'Jharkhand', 'ka': 'Karnataka', 'kl': 'Kerala',
    'mp': 'Madhya Pradesh', 'mh': 'Maharashtra', 'mn': 'Manipur', 'ml': 'Meghalaya',
    'mz': 'Mizoram', 'nl': 'Nagaland', 'od': 'Odisha', 'pb': 'Punjab',
    'rj': 'Rajasthan', 'sk': 'Sikkim', 'tn': 'Tamil Nadu', 'tg': 'Telangana', 'ts': 'Telangana',
    'tr': 'Tripura', 'up': 'Uttar Pradesh', 'uk': 'Uttarakhand', 'wb': 'West Bengal',
    'an': 'Andaman and Nicobar Islands', 'ch': 'Chandigarh',
    'dnhdd': 'Dadra and Nagar Haveli and Daman and Diu', 'dd': 'Dadra and Nagar Haveli and Daman and Diu',
    'dl': 'Delhi', 'jk': 'Jammu and Kashmir', 'la': 'Ladakh',
    'ld': 'Lakshadweep', 'py': 'Puducherry'
}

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

EXPLICIT_SCHEME_MAP = {
    # Central schemes mislabeled as STATE or without state
    'myscheme_cbssc-msy': ('CENTRAL', None, 'Ministry of Social Justice and Empowerment'),
    'myscheme_sagy': ('CENTRAL', None, 'Ministry of Rural Development'),
    'myscheme_visvas': ('CENTRAL', None, 'Ministry of Social Justice and Empowerment'),
    'myscheme_kvpy': ('CENTRAL', None, 'Ministry of Science and Technology'),
    'myscheme_aogeusy': ('CENTRAL', None, 'Ministry of Ayush'),
    'myscheme_aaby': ('CENTRAL', None, 'Ministry of Finance'),
    'myscheme_mmksy': ('CENTRAL', None, 'Ministry of Agriculture and Farmers Welfare'),
    'myscheme_vky': ('CENTRAL', None, 'Ministry of Tribal Affairs'),
    'myscheme_kvy': ('CENTRAL', None, 'Ministry of Skill Development and Entrepreneurship'),

    # Union Territories
    'npi_ss-dadra-and-nagar-haveli-and-daman-and-diu': ('UT', 'Dadra and Nagar Haveli and Daman and Diu', 'Government of Dadra and Nagar Haveli and Daman and Diu'),
    'myscheme_kscbocwwb': ('UT', 'Chandigarh', 'Government of Chandigarh'),

    # State Overrides
    'npi_fafehpbocwwb': ('STATE', 'Himachal Pradesh', 'Government of Himachal Pradesh'),
    'npi_ms': ('STATE', 'West Bengal', 'Government of West Bengal'),
    'npi_ss-west-bengal': ('STATE', 'West Bengal', 'Government of West Bengal'),
    'npi_yuvasree': ('STATE', 'West Bengal', 'Government of West Bengal'),
    'manage_state_repo_agricultural_inputs_subsidy_schemes_tamil_nadu': ('STATE', 'Tamil Nadu', 'Government of Tamil Nadu'),
    'myscheme_py-jbocwwb': ('STATE', 'Jharkhand', 'Government of Jharkhand'),
    'myscheme_kshbocwwb': ('STATE', 'Haryana', 'Government of Haryana'),
    'myscheme_mmmnssyhbocwwb': ('STATE', 'Haryana', 'Government of Haryana'),
    'myscheme_mmssydfahbocwwb': ('STATE', 'Haryana', 'Government of Haryana'),
    'myscheme_mmspvyhbocwwb': ('STATE', 'Haryana', 'Government of Haryana'),
    'myscheme_vsympbocwwb': ('STATE', 'Madhya Pradesh', 'Government of Madhya Pradesh'),
    'myscheme_aavy': ('STATE', 'Uttar Pradesh', 'Government of Uttar Pradesh'),
    'myscheme_dapjsss': ('STATE', 'Uttar Pradesh', 'Government of Uttar Pradesh'),
    'myscheme_mppcy': ('STATE', 'Uttar Pradesh', 'Government of Uttar Pradesh'),
    'myscheme_mccspy': ('STATE', 'Uttar Pradesh', 'Government of Uttar Pradesh'),
    'myscheme_uppy': ('STATE', 'Haryana', 'Government of Haryana'),
    'myscheme_uspy': ('STATE', 'Haryana', 'Government of Haryana'),
    'myscheme_thgmbs': ('STATE', 'Madhya Pradesh', 'Government of Madhya Pradesh'),
    'myscheme_mmsspsy': ('STATE', 'Madhya Pradesh', 'Government of Madhya Pradesh'),
    'myscheme_vcy': ('STATE', 'Himachal Pradesh', 'Government of Himachal Pradesh'),
    'myscheme_pjayjiss': ('STATE', 'Rajasthan', 'Government of Rajasthan'),
}


def slugify(text: str) -> str:
    """Generate a clean ASCII alphanumeric slug."""
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii")
    text = re.sub(r"[^\w\s-]", "", text).strip().lower()
    return re.sub(r"[-\s]+", "_", text)


def is_title_acronym(parenthetical: str, title: str) -> bool:
    """Check if parenthetical content is a simple acronym of the title itself."""
    clean_p = re.sub(r'[^a-z0-9]', '', parenthetical.lower())
    if not clean_p or len(clean_p) > 20:
        return False
    # Never treat a board or welfare corporation as an acronym
    if 'bocw' in clean_p or 'welfareboard' in clean_p or 'nigam' in clean_p or 'corporation' in clean_p:
        return False
    # Never treat state/UT names as acronyms
    for s in INDIAN_STATES + INDIAN_UTS:
        if s.lower() in clean_p:
            return False

    words = re.findall(r'[a-z0-9]+', title.lower())
    initials = ''.join(w[0] for w in words)
    main_words = [w for w in words if w not in ('of', 'for', 'the', 'and', 'in', 'to', 'on', 'with', 'at')]
    main_initials = ''.join(w[0] for w in main_words)

    if clean_p in (initials, main_initials):
        return True

    # Composite acronyms starting with pm (e.g. pm-kisan, pm-sym, pm-usp, pmfby, pmay-u)
    title_compact = ''.join(words)
    if clean_p.startswith('pm') and clean_p[2:] in title_compact:
        return True

    known_generic_tags = {
        'dbt', 'pmkisandbt', 'pmmvydbt', 'nsapdbt', 'ujjwala20',
        'governmenttoptiercover', 'sisfs', 'pmjay', 'pmegp', 'clss'
    }
    if clean_p in known_generic_tags:
        return True

    return False


def normalize_state_or_ut(name: str) -> str:
    """Normalize state/UT names to canonical official 28 States + 8 UTs."""
    if not name:
        return name
    n = name.strip()
    if n in (
        'Dadra & Nagar Haveli and Daman & Diu',
        'Dadra and Nagar Haveli and Daman & Diu',
        'Dadra & Nagar Haveli and Daman and Diu',
        'DNH and DD',
        'DNH & DD',
    ):
        return 'Dadra and Nagar Haveli and Daman and Diu'
    if n in ('Jammu & Kashmir', 'J&K'):
        return 'Jammu and Kashmir'
    if n in ('Andaman & Nicobar Islands', 'A&N Islands'):
        return 'Andaman and Nicobar Islands'
    return n


def clean_scheme_name(name: str, state_name: str = None) -> str:
    """Normalize scheme title while preserving distinctive state, board, and component identity."""
    t = name.lower().strip()
    if state_name:
        s_low = state_name.lower()
        t = re.sub(r'[\(\-\:]\s*' + re.escape(s_low) + r'\s*[\)]?', ' ', t)

    def repl(m):
        content = m.group(1)
        if is_title_acronym(content, name):
            return ' '
        return m.group(0)

    t = re.sub(r'\(([^)]+)\)', repl, t)
    t = re.sub(r'[^a-z0-9\s]', ' ', t)
    return ' '.join(t.split())


def purify():
    print(f"[*] Starting CivixAI Phase 12 Data Purification on {DB_PATH}")
    assert DB_PATH.exists(), f"Target database {DB_PATH} not found!"
    assert BACKUP_PATH.exists(), f"Pre-purification backup {BACKUP_PATH} missing!"

    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode = WAL;")
    conn.execute("PRAGMA foreign_keys = OFF;")
    cur = conn.cursor()

    # Load snapshot 773 if available
    ms_773 = {}
    if MYSCHEME_773_PATH.exists():
        with open(MYSCHEME_773_PATH, 'r', encoding='utf-8') as f:
            ms_773 = json.load(f)
        print(f"[*] Loaded snapshot 773 data with {len(ms_773)} schemes.")

    # -------------------------------------------------------------------------
    # STEP 1: ENTITY CLASSIFICATION & NON-WELFARE SEPARATION
    # -------------------------------------------------------------------------
    print("\n[Step 1] Applying strict non-welfare separation...")

    # Default to CITIZEN_WELFARE
    cur.execute("""
    UPDATE programme_discovery
    SET classification_type = 'CITIZEN_WELFARE',
        is_welfare_scheme = 1,
        is_commercial = 0,
        is_administrative_service = 0;
    """)

    # 1. Commercial Products (5)
    cur.execute(f"""
    UPDATE programme_discovery
    SET is_commercial = 1,
        is_welfare_scheme = 0,
        classification_type = 'COMMERCIAL_PRODUCT'
    WHERE programme_id IN ({','.join('?' for _ in KNOWN_COMMERCIAL_IDS)});
    """, KNOWN_COMMERCIAL_IDS)
    print(f"    Commercial products marked: {cur.rowcount} rows")

    # 2. Administrative Services (23)
    admin_placeholders = ','.join('?' for _ in KNOWN_ADMIN_SERVICE_IDS)
    cur.execute(f"""
    UPDATE programme_discovery
    SET is_administrative_service = 1,
        is_welfare_scheme = 0,
        classification_type = 'ADMINISTRATIVE_SERVICE'
    WHERE programme_id LIKE 'gov_services_portal_%' OR programme_id IN ({admin_placeholders});
    """, KNOWN_ADMIN_SERVICE_IDS)
    print(f"    Administrative services marked: {cur.rowcount} rows")

    # 3. Employer Programmes (315)
    cur.execute("""
    UPDATE programme_discovery
    SET is_welfare_scheme = 0,
        classification_type = 'EMPLOYER_PROGRAMME'
    WHERE eligibility_status = 'EMPLOYER_ONLY'
      AND is_commercial = 0
      AND is_administrative_service = 0;
    """)
    print(f"    Employer programmes marked: {cur.rowcount} rows")

    # 4. Institutional Grants (256)
    cur.execute("""
    UPDATE programme_discovery
    SET is_welfare_scheme = 0,
        classification_type = 'INSTITUTIONAL_GRANT'
    WHERE eligibility_status = 'INSTITUTIONAL_ONLY'
      AND is_commercial = 0
      AND is_administrative_service = 0;
    """)
    print(f"    Institutional grants marked: {cur.rowcount} rows")

    # 5. Implementation Components (48)
    cur.execute("""
    UPDATE programme_discovery
    SET is_welfare_scheme = 0,
        classification_type = 'IMPLEMENTATION_COMPONENT'
    WHERE eligibility_status = 'IMPLEMENTATION_COMPONENT'
      AND is_commercial = 0
      AND is_administrative_service = 0;
    """)
    print(f"    Implementation components marked: {cur.rowcount} rows")

    # 6. Departmental Programmes (21)
    cur.execute("""
    UPDATE programme_discovery
    SET is_welfare_scheme = 0,
        classification_type = 'DEPARTMENTAL_PROGRAMME'
    WHERE eligibility_status = 'DEPARTMENT_ONLY'
      AND is_commercial = 0
      AND is_administrative_service = 0;
    """)
    print(f"    Departmental programmes marked: {cur.rowcount} rows")

    # 7. Open Government Data (8)
    cur.execute("""
    UPDATE programme_discovery
    SET is_welfare_scheme = 0,
        classification_type = 'OPEN_GOVERNMENT_DATA'
    WHERE official_url LIKE '%data.gov.in%'
      AND is_commercial = 0
      AND is_administrative_service = 0;
    """)
    print(f"    Open Government Data datasets marked: {cur.rowcount} rows")

    # 8. Scraped Artifacts (6)
    cur.execute(f"""
    UPDATE programme_discovery
    SET is_welfare_scheme = 0,
        classification_type = 'SCRAPED_ARTIFACT'
    WHERE programme_id IN ({','.join('?' for _ in SCRAPED_ARTIFACT_IDS)})
      AND is_commercial = 0
      AND is_administrative_service = 0;
    """, SCRAPED_ARTIFACT_IDS)
    print(f"    Scraped artifacts marked: {cur.rowcount} rows")

    # 9. Informational Pages (14)
    cur.execute("""
    UPDATE programme_discovery
    SET is_welfare_scheme = 0,
        classification_type = 'INFORMATIONAL_PAGE'
    WHERE eligibility_status = 'INFORMATIONAL'
      AND is_commercial = 0
      AND is_administrative_service = 0
      AND classification_type = 'CITIZEN_WELFARE';
    """)
    print(f"    Informational pages marked: {cur.rowcount} rows")

    conn.commit()

    # -------------------------------------------------------------------------
    # STEP 2: RESOLUTION & ACCURATE ATTRIBUTION OF 295 STATE/UT RECORDS
    # -------------------------------------------------------------------------
    print("\n[Step 2] Resolving and attributing State / UT records...")

    # Fetch all discovery records to verify and resolve any missing state_or_ut
    cur.execute("SELECT programme_id, canonical_name, authority, ministry, department, official_url, jurisdiction, state_or_ut, source_records FROM programme_discovery;")
    all_discovery = cur.fetchall()

    attribution_updates = []

    for r in all_discovery:
        pid = r['programme_id']
        name = r['canonical_name']
        auth = r['authority']
        min_ = r['ministry']
        dept = r['department']
        url = r['official_url'] or ''
        jur = r['jurisdiction']
        st = r['state_or_ut']
        src = r['source_records']

        # If already explicit override
        if pid in EXPLICIT_SCHEME_MAP:
            o_jur, o_st, o_auth = EXPLICIT_SCHEME_MAP[pid]
            attribution_updates.append((o_jur, normalize_state_or_ut(o_st), o_auth, pid))
            continue

        # Check prefix state_xx_
        m = re.match(r'^state_([a-z]+)_', pid)
        if m and m.group(1) in STATE_CODE_MAP:
            s_name = normalize_state_or_ut(STATE_CODE_MAP[m.group(1)])
            o_jur = 'UT' if s_name in INDIAN_UTS else 'STATE'
            o_auth = auth if (auth and 'Government of' in auth) else f"Government of {s_name}"
            attribution_updates.append((o_jur, s_name, o_auth, pid))
            continue

        # Check myscheme 773 snapshot
        if pid in ms_773:
            bd = ms_773[pid].get('data', {}).get('data', {}).get('en', {}).get('basicDetails', {})
            lvl = bd.get('level', {}).get('label') if bd.get('level') else None
            st_obj = bd.get('state')
            if lvl == 'Central':
                nm = bd.get('nodalMinistryName', {}).get('label') if bd.get('nodalMinistryName') else (auth or 'Government of India')
                attribution_updates.append(('CENTRAL', None, nm, pid))
                continue
            elif st_obj and isinstance(st_obj, dict) and st_obj.get('label'):
                s_name = normalize_state_or_ut(st_obj.get('label'))
                o_jur = 'UT' if s_name in INDIAN_UTS else 'STATE'
                attribution_updates.append((o_jur, s_name, auth, pid))
                continue

        # If state_or_ut already set, ensure jurisdiction is correctly synchronized
        if st and st.strip():
            st_clean = normalize_state_or_ut(st.strip())
            if st_clean in INDIAN_UTS:
                attribution_updates.append(('UT', st_clean, auth, pid))
            elif st_clean in INDIAN_STATES:
                attribution_updates.append(('STATE', st_clean, auth, pid))
            continue

        # Check authority / ministry for state mentions
        auth_full = f"{auth or ''} {min_ or ''} {dept or ''} {url}"
        matched_st = None
        matched_jur = None
        for ut in INDIAN_UTS:
            if ut.lower() in auth_full.lower():
                matched_st = ut
                matched_jur = 'UT'
                break
        if not matched_st:
            for s in INDIAN_STATES:
                if s.lower() in auth_full.lower():
                    matched_st = s
                    matched_jur = 'STATE'
                    break

        if matched_st:
            attribution_updates.append((matched_jur, matched_st, auth, pid))

    # Apply all updates
    cur.executemany("""
    UPDATE programme_discovery
    SET jurisdiction = ?,
        state_or_ut = ?,
        authority = COALESCE(?, authority)
    WHERE programme_id = ?;
    """, attribution_updates)
    conn.commit()
    print(f"    Applied attribution updates to {len(attribution_updates)} records.")

    # -------------------------------------------------------------------------
    # STEP 3: DEDICATED CATALOG TABLES CREATION
    # -------------------------------------------------------------------------
    print("\n[Step 3] Isolating dedicated non-welfare catalog tables...")

    for tbl in ['employer_programmes_catalog', 'institutional_grants_catalog', 'administrative_services_catalog', 'commercial_products_catalog']:
        cur.execute("SELECT type FROM sqlite_master WHERE name = ?;", (tbl,))
        row = cur.fetchone()
        if row:
            if row[0] == 'view':
                cur.execute(f"DROP VIEW {tbl};")
            else:
                cur.execute(f"DROP TABLE {tbl};")

    cur.execute("""
    CREATE TABLE employer_programmes_catalog AS
    SELECT * FROM programme_discovery WHERE classification_type = 'EMPLOYER_PROGRAMME';
    """)
    cur.execute("SELECT count(*) FROM employer_programmes_catalog;")
    print(f"    employer_programmes_catalog created: {cur.fetchone()[0]} rows")

    cur.execute("""
    CREATE TABLE institutional_grants_catalog AS
    SELECT * FROM programme_discovery WHERE classification_type = 'INSTITUTIONAL_GRANT';
    """)
    cur.execute("SELECT count(*) FROM institutional_grants_catalog;")
    print(f"    institutional_grants_catalog created: {cur.fetchone()[0]} rows")

    cur.execute("""
    CREATE TABLE administrative_services_catalog AS
    SELECT * FROM programme_discovery WHERE classification_type = 'ADMINISTRATIVE_SERVICE';
    """)
    cur.execute("SELECT count(*) FROM administrative_services_catalog;")
    print(f"    administrative_services_catalog created: {cur.fetchone()[0]} rows")

    cur.execute("""
    CREATE TABLE commercial_products_catalog AS
    SELECT * FROM programme_discovery WHERE classification_type = 'COMMERCIAL_PRODUCT';
    """)
    cur.execute("SELECT count(*) FROM commercial_products_catalog;")
    print(f"    commercial_products_catalog created: {cur.fetchone()[0]} rows")

    conn.commit()

    # -------------------------------------------------------------------------
    # STEP 4: CANONICAL DEDUPLICATION & RE-CLUSTERING
    # -------------------------------------------------------------------------
    print("\n[Step 4] Re-clustering and deduplicating canonical schemes...")

    # Fetch updated discovery rows
    cur.execute("SELECT * FROM programme_discovery ORDER BY programme_id;")
    all_updated = cur.fetchall()

    clusters = defaultdict(list)
    for r in all_updated:
        jur = r['jurisdiction'] or 'CENTRAL'
        st = r['state_or_ut'] or ''
        norm_name = clean_scheme_name(r['canonical_name'], st)
        # Cluster key strictly partitions by jurisdiction and state/UT
        cluster_key = (jur, st, norm_name)
        clusters[cluster_key].append(r)

    print(f"    Formed {len(clusters)} canonical scheme clusters from {len(all_updated)} discovery records.")

    # Add additive columns if missing and clear canonical_schemes table
    cur.execute("PRAGMA table_info(canonical_schemes);")
    existing_cs_cols = {col[1] for col in cur.fetchall()}
    if "is_welfare_scheme" not in existing_cs_cols:
        cur.execute("ALTER TABLE canonical_schemes ADD COLUMN is_welfare_scheme INTEGER DEFAULT 1;")
    if "classification_type" not in existing_cs_cols:
        cur.execute("ALTER TABLE canonical_schemes ADD COLUMN classification_type VARCHAR(64) DEFAULT 'CITIZEN_WELFARE';")
    cur.execute("DELETE FROM canonical_schemes;")

    canonical_insertions = []
    discovery_mappings = []
    multi_count = 0
    seen_canonical_ids = set()

    for (c_jur, c_st, norm_title), members in clusters.items():
        if len(members) > 1:
            multi_count += 1

        # Pick best representative member
        best = members[0]
        for m in members:
            m_url = m['official_url'] or ''
            b_url = best['official_url'] or ''
            m_score = 2 if ('.gov.in' in m_url or '.nic.in' in m_url) else 1
            b_score = 2 if ('.gov.in' in b_url or '.nic.in' in b_url) else 1
            if m_score > b_score:
                best = m
            elif m_score == b_score and len(m['canonical_name']) > len(best['canonical_name']):
                best = m

        # Generate canonical ID
        primary_slug = slugify(norm_title)[:55]
        if not primary_slug:
            primary_slug = slugify(best['programme_id'])[:55]
        
        # Add jurisdiction prefix or state prefix to canonical ID for clarity
        if c_jur == 'CENTRAL':
            base_id = f"cs_cen_{primary_slug}"
        elif c_st:
            state_slug = slugify(c_st)[:8]
            base_id = f"cs_{state_slug}_{primary_slug}"
        else:
            base_id = f"cs_{primary_slug}"

        canonical_id = base_id
        counter = 1
        while canonical_id in seen_canonical_ids:
            canonical_id = f"{base_id}_{counter}"
            counter += 1
        seen_canonical_ids.add(canonical_id)

        c_name = best['canonical_name']
        c_category = best['category']
        central_or_state = 'CENTRAL' if c_jur == 'CENTRAL' else c_st
        c_auth = best['authority'] or best['ministry'] or ('Government of India' if c_jur == 'CENTRAL' else f"Government of {c_st}")
        source_count = len(members)
        primary_url = best['official_url']
        is_welfare = best['is_welfare_scheme']
        class_type = best['classification_type']

        canonical_insertions.append((
            canonical_id,
            c_name,
            c_category,
            central_or_state,
            c_auth,
            source_count,
            primary_url,
            c_jur,
            is_welfare,
            class_type
        ))

        # Build source records metadata linking all members
        source_records_payload = json.dumps([
            {
                "programme_id": m["programme_id"],
                "canonical_name": m["canonical_name"],
                "authority": m["authority"],
                "official_url": m["official_url"],
                "jurisdiction": m["jurisdiction"],
                "state_or_ut": m["state_or_ut"]
            } for m in members
        ])

        for m in members:
            discovery_mappings.append((canonical_id, source_records_payload, m['programme_id']))

    # Insert canonical schemes in batch
    cur.executemany("""
    INSERT INTO canonical_schemes (
        canonical_id, canonical_name, category, central_or_state, authority,
        source_record_count, primary_source_url, jurisdiction, is_welfare_scheme, classification_type
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
    """, canonical_insertions)

    # Update programme_discovery with canonical_scheme_id and linked source_records
    cur.executemany("""
    UPDATE programme_discovery
    SET canonical_scheme_id = ?,
        source_records = ?
    WHERE programme_id = ?;
    """, discovery_mappings)

    conn.commit()
    print(f"    Inserted {len(canonical_insertions)} canonical schemes.")
    print(f"    True multi-source duplicate clusters: {multi_count}")
    print(f"    Updated canonical_scheme_id and source_records on {len(discovery_mappings)} discovery rows.")

    # -------------------------------------------------------------------------
    # STEP 5: VERIFICATION AND VALIDATION
    # -------------------------------------------------------------------------
    print("\n" + "=" * 60)
    print("STEP 5: COMPREHENSIVE FORENSIC VERIFICATION")
    print("=" * 60)

    # 1. Total records check
    cur.execute("SELECT count(*) FROM programme_discovery;")
    total_disc = cur.fetchone()[0]
    print(f"[Check 1] Total Discovery Records: {total_disc} (must be 5,742)")
    assert total_disc == 5742, f"Expected 5,742 discovery rows, got {total_disc}"

    # 2. Classification Breakdown
    print("\n[Check 2] Entity Classification Breakdown:")
    cur.execute("""
    SELECT classification_type, count(*), sum(case when is_welfare_scheme=1 then 1 else 0 end)
    FROM programme_discovery
    GROUP BY classification_type
    ORDER BY count(*) DESC;
    """)
    for r in cur.fetchall():
        print(f"  {r[0]}: {r[1]} rows ({r[2]} welfare)")

    # 3. Unspecified records check
    cur.execute("""
    SELECT count(*)
    FROM programme_discovery
    WHERE classification_type = 'CITIZEN_WELFARE'
      AND (jurisdiction IN ('STATE', 'UT'))
      AND (state_or_ut IS NULL OR state_or_ut = '');
    """)
    unspec_cnt = cur.fetchone()[0]
    print(f"\n[Check 3] Unspecified State/UT Welfare Records: {unspec_cnt} (MUST BE 0)")
    assert unspec_cnt == 0, f"Found {unspec_cnt} unspecified welfare records!"

    # 4. Jurisdiction breakdown in CITIZEN_WELFARE
    print("\n[Check 4] CITIZEN_WELFARE Jurisdiction Breakdown:")
    cur.execute("""
    SELECT jurisdiction, count(*)
    FROM programme_discovery
    WHERE classification_type = 'CITIZEN_WELFARE'
    GROUP BY jurisdiction;
    """)
    for r in cur.fetchall():
        print(f"  {r[0]}: {r[1]} schemes")

    # 5. State / UT coverage check (must cover all 28 States and 8 UTs)
    cur.execute("""
    SELECT DISTINCT state_or_ut
    FROM programme_discovery
    WHERE classification_type = 'CITIZEN_WELFARE'
      AND state_or_ut IS NOT NULL AND state_or_ut != '';
    """)
    found_states = set(r[0] for r in cur.fetchall())
    print(f"\n[Check 5] States & UTs represented in Welfare schemes: {len(found_states)} / 36")
    missing_states = [s for s in INDIAN_STATES if s not in found_states]
    missing_uts = [u for u in INDIAN_UTS if u not in found_states]
    print(f"  Missing States: {missing_states}")
    print(f"  Missing UTs: {missing_uts}")
    assert len(found_states) == 36, "Not all 28 States and 8 UTs are represented!"

    # 6. Dedicated catalog tables verification
    print("\n[Check 6] Dedicated Catalog Tables Row Counts:")
    for tbl in ['employer_programmes_catalog', 'institutional_grants_catalog', 'administrative_services_catalog', 'commercial_products_catalog']:
        cur.execute(f"SELECT count(*) FROM {tbl};")
        cnt = cur.fetchone()[0]
        print(f"  {tbl}: {cnt} rows")

    # 7. Multi-source cluster purity check (0 cross-contamination)
    print("\n[Check 7] Canonical Cluster Purity Check:")
    cur.execute("""
    SELECT c.canonical_id, c.canonical_name, c.jurisdiction, c.central_or_state, count(p.programme_id) as member_count
    FROM canonical_schemes c
    JOIN programme_discovery p ON p.canonical_scheme_id = c.canonical_id
    GROUP BY c.canonical_id
    HAVING member_count > 1;
    """)
    multi_clusters = cur.fetchall()
    print(f"  Total multi-source clusters: {len(multi_clusters)}")

    cross_contam = 0
    for cid, cname, cjur, cst, mcnt in multi_clusters:
        cur.execute("SELECT jurisdiction, state_or_ut FROM programme_discovery WHERE canonical_scheme_id = ?", (cid,))
        members = cur.fetchall()
        jurs = set(m[0] for m in members)
        states = set(m[1] for m in members if m[1])
        if len(jurs) > 1 or len(states) > 1:
            cross_contam += 1
            print(f"  CROSS CONTAMINATION in {cid}: jurs={jurs}, states={states}")

    print(f"  Cross-jurisdiction / Cross-state contamination count: {cross_contam} (MUST BE 0)")
    assert cross_contam == 0, f"Found {cross_contam} contaminated clusters!"

    conn.close()
    print("\n[SUCCESS] All forensic audit, purification, and verification checks PASSED with 0 errors!")


if __name__ == "__main__":
    purify()
