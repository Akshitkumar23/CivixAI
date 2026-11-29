import sqlite3
import json

sql_updates = []
for path in ['data/civix.db', 'd1/civix_d1.db']:
    conn = sqlite3.connect(path)
    cur = conn.cursor()
    cur.execute("SELECT id, expected_value FROM eligibility_rules")
    for r in cur.fetchall():
        rid, val = r
        try:
            json.loads(val)
        except Exception:
            json_val = json.dumps(val)
            cur.execute("UPDATE eligibility_rules SET expected_value = ? WHERE id = ?", (json_val, rid))
            if path == 'data/civix.db':
                sql_updates.append(f"UPDATE eligibility_rules SET expected_value = {json.dumps(json_val)} WHERE id = '{rid}';")
    conn.commit()
    conn.close()

print(f"Updated {len(sql_updates)} rules in local databases.")
with open('scripts/remote_rule_json_update.sql', 'w', encoding='utf-8') as f:
    f.write('\n'.join(sql_updates))
print("Saved remote updates to scripts/remote_rule_json_update.sql")
