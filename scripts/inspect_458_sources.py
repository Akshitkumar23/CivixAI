import os
import json
import sqlite3

# Load the 458 programme_ids from pre_purification db
backup_conn = sqlite3.connect('data/civix_pre_purification_phase12.db')
b_cur = backup_conn.cursor()
b_cur.execute("""
    SELECT programme_id, canonical_name, authority, ministry, department, state_or_ut, official_url, category, beneficiary_type, classification_type
    FROM programme_discovery
    WHERE benefit_summary = 'AVAILABLE_IN_SOURCE'
""")
target_rows = b_cur.fetchall()
backup_conn.close()

print(f"Total target records from pre_purification: {len(target_rows)}")

# Load myscheme_773_raw.json
with open('data/snapshots/myscheme_773_raw.json', 'r', encoding='utf-8') as f:
    myscheme_773 = json.load(f)

# Load india_gov_schemes_raw.json if exists
india_gov_raw = {}
if os.path.exists('data/snapshots/india_gov_schemes_raw.json'):
    with open('data/snapshots/india_gov_schemes_raw.json', 'r', encoding='utf-8') as f:
        india_gov_raw = json.load(f)
    print(f"india_gov_schemes_raw.json entries: {len(india_gov_raw)}")

# Check myscheme_details.db
myscheme_db_conn = sqlite3.connect('data/snapshots/myscheme_details.db')
m_cur = myscheme_db_conn.cursor()
m_cur.execute("SELECT name FROM sqlite_master WHERE type='table'")
m_tables = [r[0] for r in m_cur.fetchall()]
print(f"myscheme_details.db tables: {m_tables}")

# Check coverage for the 458 target records
in_myscheme_773 = 0
in_myscheme_db = 0
in_india_gov = 0
in_recovered_raw = 0

recovered_files = set(os.listdir('data/snapshots/recovered_raw')) if os.path.exists('data/snapshots/recovered_raw') else set()

for r in target_rows:
    pid = r[0]
    matched = False
    if pid in myscheme_773:
        in_myscheme_773 += 1
        matched = True
    # check without prefix or with prefix
    alt_pid = pid.replace('myscheme_', '') if pid.startswith('myscheme_') else f"myscheme_{pid}"
    if not matched and alt_pid in myscheme_773:
        in_myscheme_773 += 1
        matched = True
    
    # check recovered raw
    if f"{pid}.html" in recovered_files:
        in_recovered_raw += 1
    
    # check india_gov
    if pid in india_gov_raw:
        in_india_gov += 1

print(f"Matches in myscheme_773_raw.json: {in_myscheme_773}")
print(f"Matches in recovered_raw: {in_recovered_raw}")
print(f"Matches in india_gov_raw: {in_india_gov}")

# Inspect sample matched record from myscheme_773
for r in target_rows[:5]:
    pid = r[0]
    print(f"\nTarget PID: {pid} | Name: {r[1]}")
    if pid in myscheme_773:
        data_item = myscheme_773[pid]
        print(f"  Found in myscheme_773! Keys: {list(data_item.keys())}")
    else:
        print(f"  Not in myscheme_773 directly")

myscheme_db_conn.close()
