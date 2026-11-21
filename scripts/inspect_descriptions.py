import sqlite3

conn = sqlite3.connect('data/civix.db')
cur = conn.cursor()

cur.execute("""
    SELECT count(*) FROM programme_discovery
    WHERE description LIKE '%[Provisional Summary based on official metadata]%'
""")
print("[Provisional Summary...] count in description:", cur.fetchone()[0])

cur.execute("""
    SELECT count(*) FROM programme_discovery
    WHERE provisional_summary LIKE '%[Provisional Summary based on official metadata]%'
""")
print("[Provisional Summary...] count in provisional_summary:", cur.fetchone()[0])

cur.execute("""
    SELECT count(*) FROM programme_discovery
    WHERE description LIKE '%Deterministic official eligibility criteria%'
""")
print("Deterministic official... count in description:", cur.fetchone()[0])

cur.execute("""
    SELECT count(*) FROM programme_discovery
    WHERE pipeline_status_text LIKE '%Deterministic%'
""")
print("Deterministic count in pipeline_status_text:", cur.fetchone()[0])

cur.execute("""
    SELECT programme_id, canonical_name, description, provisional_summary, pipeline_status_text, description_status
    FROM programme_discovery
    WHERE description_status = 'STATUS_FLAG_ONLY'
    LIMIT 5
""")
print("\nSample STATUS_FLAG_ONLY records:")
for r in cur.fetchall():
    print("ID:", r[0])
    print("Name:", r[1])
    print("Desc:", str(r[2])[:150])
    print("Prov:", str(r[3])[:150])
    print("Pipe:", r[4])
    print("Status:", r[5])
    print("-" * 50)

conn.close()
