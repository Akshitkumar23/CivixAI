import sqlite3

conn = sqlite3.connect('data/civix.db')
cur = conn.cursor()

up_pids = [
    'state_up_uttar_pradesh_vridhavastha_pensi',
    'myscheme_upoaps',
    'npi_wpup',
    'npi_dpyup',
    'state_up_swami_vivekananda_yuva_sashaktikaran',
    'state_up_bc_sakhi_yojana',
    'state_up_uttar_pradesh_shadi_anudan_yojan',
    'npi_mpss',
    'myscheme_mmyuva',
    'myscheme_mmkpy',
    'myscheme_upmbsyg'
]

print("Checking schemes table for UP IDs:")
for pid in up_pids:
    row = cur.execute("SELECT id, canonical_name, current_version_number FROM schemes WHERE id = ? OR canonical_name LIKE ?", (pid, f"%{pid}%")).fetchone()
    if row:
        print(f"FOUND in schemes: {row}")
    else:
        # Check canonical_schemes
        cs = cur.execute("SELECT canonical_id, canonical_name FROM canonical_schemes WHERE canonical_id = ? OR canonical_id LIKE ?", (pid, f"%{pid}%")).fetchone()
        if cs:
            print(f"FOUND in canonical_schemes: {cs}")

# Check all tables with 'rule' in them
rule_tables = [r[0] for r in cur.execute("SELECT name FROM sqlite_master WHERE type='table' AND name LIKE '%rule%'").fetchall()]
print("\nRule tables:", rule_tables)

# Check all scheme versions in schemes
cur.execute("SELECT id, canonical_name, state_or_ut, jurisdiction FROM schemes")
all_schemes = cur.fetchall()
print(f"\nTotal schemes in schemes table: {len(all_schemes)}")
juris_counts = {}
for s in all_schemes:
    j = s[3]
    juris_counts[j] = juris_counts.get(j, 0) + 1
print("Jurisdiction counts in schemes table:", juris_counts)
