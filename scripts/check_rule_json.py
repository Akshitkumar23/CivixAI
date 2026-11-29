import sqlite3
import json

for path in ['data/civix.db', 'd1/civix_d1.db']:
    conn = sqlite3.connect(path)
    cur = conn.cursor()
    cur.execute("SELECT id, fact_key, expected_value FROM eligibility_rules")
    invalid = []
    for r in cur.fetchall():
        rid, fk, val = r
        try:
            json.loads(val)
        except Exception:
            invalid.append((rid, fk, val))
    print(path, "invalid json count:", len(invalid))
    if invalid:
        print(" sample:", invalid[:5])
    conn.close()
