import os
import json
import sqlite3

backup_conn = sqlite3.connect('data/civix_pre_purification_phase12.db')
b_cur = backup_conn.cursor()
b_cur.execute("""
    SELECT programme_id, canonical_name, authority, ministry, department, state_or_ut, official_url, category, beneficiary_type, classification_type, description
    FROM programme_discovery
    WHERE benefit_summary = 'AVAILABLE_IN_SOURCE'
""")
targets = b_cur.fetchall()
backup_conn.close()

civix_conn = sqlite3.connect('data/civix.db')
c_cur = civix_conn.cursor()

myscheme_db_conn = sqlite3.connect('data/snapshots/myscheme_details.db')
m_cur = myscheme_db_conn.cursor()

with open('data/snapshots/myscheme_773_raw.json', 'r', encoding='utf-8') as f:
    myscheme_773 = json.load(f)

recovered_files = set(os.listdir('data/snapshots/recovered_raw'))

results = {
    'in_benefits_table': 0,
    'in_recovered_raw': 0,
    'in_myscheme_snapshots': 0,
    'in_myscheme_773': 0,
    'has_any_source': 0,
    'no_source': 0
}

no_source_records = []

for r in targets:
    pid = r[0]
    name = r[1]
    has_source = False
    source_type = []

    # 1. benefits table
    c_cur.execute("SELECT b.description, b.fixed_amount, b.max_amount FROM benefits b JOIN scheme_versions sv ON b.scheme_version_id = sv.id WHERE sv.scheme_id = ?", (pid,))
    b_rows = c_cur.fetchall()
    if b_rows and b_rows[0][0]:
        results['in_benefits_table'] += 1
        has_source = True
        source_type.append('benefits_table')

    # 2. recovered raw
    if f"{pid}.html" in recovered_files:
        results['in_recovered_raw'] += 1
        has_source = True
        source_type.append('recovered_raw')

    # 3. myscheme_snapshots
    m_cur.execute("SELECT raw_json FROM myscheme_snapshots WHERE scheme_id = ?", (pid,))
    mrow = m_cur.fetchone()
    if mrow:
        results['in_myscheme_snapshots'] += 1
        has_source = True
        source_type.append('myscheme_snapshots')

    # 4. myscheme_773
    if pid in myscheme_773:
        results['in_myscheme_773'] += 1
        has_source = True
        source_type.append('myscheme_773')

    if has_source:
        results['has_any_source'] += 1
    else:
        results['no_source'] += 1
        no_source_records.append((pid, name, r[2], r[6]))

print("Source coverage for 458 records:")
for k, v in results.items():
    print(f"  {k}: {v}")

print(f"\nNo source records ({len(no_source_records)}):")
for n in no_source_records:
    print(n)

civix_conn.close()
myscheme_db_conn.close()
