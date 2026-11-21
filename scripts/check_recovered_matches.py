import os
import sqlite3

backup_conn = sqlite3.connect('data/civix_pre_purification_phase12.db')
b_cur = backup_conn.cursor()
b_cur.execute("SELECT programme_id, canonical_name FROM programme_discovery WHERE benefit_summary = 'AVAILABLE_IN_SOURCE'")
targets = b_cur.fetchall()
backup_conn.close()

files = set(os.listdir('data/snapshots/recovered_raw'))

matched = []
unmatched = []

for pid, cname in targets:
    if f"{pid}.html" in files:
        matched.append((pid, cname, f"{pid}.html"))
    else:
        # try without prefix or other variations
        unmatched.append((pid, cname))

print(f"Direct match in recovered_raw: {len(matched)}")
print(f"Unmatched: {len(unmatched)}")

print("\nSample 5 matched:")
for m in matched[:5]:
    print(m)

print("\nSample 5 unmatched:")
for u in unmatched[:5]:
    print(u)
