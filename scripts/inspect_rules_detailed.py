import sqlite3
import json

conn = sqlite3.connect("d1/civix_d1.db")
c = conn.cursor()

query = """
SELECT er.fact_key, er.operator, er.expected_value, er.reason_code, s.id, s.canonical_name
FROM eligibility_rules er
JOIN scheme_versions sv ON sv.id = er.scheme_version_id
JOIN schemes s ON s.id = sv.scheme_id AND sv.version_number = s.current_version_number
ORDER BY er.fact_key, s.id
"""
c.execute(query)
rows = c.fetchall()

print(f"Total rules across published 135 schemes: {len(rows)}")

fact_groups = {}
for r in rows:
    fkey = r[0]
    fact_groups.setdefault(fkey, []).append(r)

for fkey, rlist in fact_groups.items():
    non_all = [r for r in rlist if r[2] not in ('["all"]', '"all"', "['all']")]
    print(f"\nFact Key: {fkey} (Total: {len(rlist)}, Specific/Non-all: {len(non_all)})")
    for r in non_all[:8]:
        print(f"  [{r[1]}] {r[2]} ({r[3]}) -> {r[5]} ({r[4]})")
