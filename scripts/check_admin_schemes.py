import sqlite3

conn = sqlite3.connect('data/civix.db')
c = conn.cursor()
c.execute("SELECT programme_id, canonical_name, is_welfare_scheme, is_administrative_service FROM programme_discovery WHERE is_administrative_service = 1 OR is_welfare_scheme = 0")
rows = c.fetchall()
print(f"Non-welfare / Admin rows in programme_discovery ({len(rows)}):")
for r in rows:
    print(" ", r)
conn.close()
