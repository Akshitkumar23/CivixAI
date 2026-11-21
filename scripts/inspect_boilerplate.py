import sqlite3

conn = sqlite3.connect('data/civix.db')
cur = conn.cursor()

print("Checking programme_discovery columns:")
cur.execute("PRAGMA table_info(programme_discovery)")
cols = [r[1] for r in cur.fetchall()]
print(cols)

print("\nChecking description_status and pipeline_status_text values:")
cur.execute("SELECT description_status, count(*) FROM programme_discovery GROUP BY description_status")
for r in cur.fetchall():
    print(" ", r)

cur.execute("SELECT count(*) FROM programme_discovery WHERE pipeline_status_text IS NOT NULL AND pipeline_status_text != ''")
print("pipeline_status_text not empty count:", cur.fetchone()[0])

print("\nSample descriptions in programme_discovery:")
cur.execute("SELECT programme_id, description, benefit_summary, provisional_summary, pipeline_status_text FROM programme_discovery WHERE description_status IS NOT NULL LIMIT 5")
for r in cur.fetchall():
    print("ID:", r[0])
    print("  Desc:", r[1][:100] if r[1] else None)
    print("  Benefit:", r[2])
    print("  Prov:", r[3][:100] if r[3] else None)
    print("  Pipeline:", r[4])

print("\nChecking canonical_schemes table info:")
cur.execute("PRAGMA table_info(canonical_schemes)")
print([r[1] for r in cur.fetchall()])

conn.close()
