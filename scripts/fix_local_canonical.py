import sqlite3

up_canonicals = [
    ("state_up_uttar_pradesh_vridhavastha_pensi", "Uttar Pradesh Vridhavastha Pension Yojana", "Pension", "STATE", "Social Welfare Department, Government of Uttar Pradesh", 1, "https://sspy-up.gov.in", "2026-11-29 20:08:43", "STATE", 1, "CITIZEN_WELFARE"),
    ("npi_wpup", "Widow Pension - Uttar Pradesh", "Pension", "STATE", "Ministry of Women Welfare, Government of Uttar Pradesh", 1, "https://sspy-up.gov.in", "2026-11-29 20:08:43", "STATE", 1, "CITIZEN_WELFARE"),
    ("npi_mpss", "Post-matric Scholarship Scheme - Uttar Pradesh", "Education & Skill", "STATE", "Social Welfare Department, Government of Uttar Pradesh", 1, "https://scholarship.up.gov.in", "2026-11-29 20:08:43", "STATE", 1, "CITIZEN_WELFARE"),
    ("state_up_swami_vivekananda_yuva_sashaktikaran", "Swami Vivekananda Yuva Sashaktikaran Yojana (Free Tablet/Smartphone)", "Education & Skill", "STATE", "Ministry of IT and Electronics, Government of Uttar Pradesh", 1, "https://digishakti.up.gov.in", "2026-11-29 20:08:43", "STATE", 1, "CITIZEN_WELFARE"),
    ("state_up_bc_sakhi_yojana", "BC Sakhi Yojana", "Livelihood", "STATE", "Department of Rural Development, Government of Uttar Pradesh", 1, "https://srlm.up.gov.in", "2026-11-29 20:08:43", "STATE", 1, "CITIZEN_WELFARE"),
    ("state_up_uttar_pradesh_shadi_anudan_yojan", "Uttar Pradesh Shadi Anudan Yojana", "Welfare", "STATE", "Ministry of Social Welfare, Government of Uttar Pradesh", 1, "https://shadianudan.upsdc.gov.in", "2026-11-29 20:08:43", "STATE", 1, "CITIZEN_WELFARE")
]

for path in ['data/civix.db', 'd1/civix_d1.db']:
    conn = sqlite3.connect(path)
    cur = conn.cursor()
    for row in up_canonicals:
        cur.execute("""
            INSERT OR REPLACE INTO canonical_schemes 
            (canonical_id, canonical_name, category, central_or_state, authority, source_record_count, primary_source_url, created_at, jurisdiction, is_welfare_scheme, classification_type)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, row)
    conn.commit()
    
    cur.execute("PRAGMA foreign_key_check(programme_discovery)")
    fk_errors = cur.fetchall()
    print(f"{path} programme_discovery FK check: {len(fk_errors)} errors")
    conn.close()
