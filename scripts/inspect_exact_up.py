import sqlite3

conn = sqlite3.connect('data/civix.db')
cur = conn.cursor()

cur.execute("""
    SELECT programme_id, canonical_name, ministry, category, state_or_ut, official_url, description
    FROM unverified_programmes_archive
    WHERE state_or_ut = 'Uttar Pradesh'
       OR state_or_ut = 'UP'
       OR canonical_name LIKE '%Uttar Pradesh%'
       OR canonical_name LIKE '%UP %'
""")
exact_up = cur.fetchall()
print(f"Exact Uttar Pradesh records in unverified_programmes_archive: {len(exact_up)}")
for r in exact_up:
    print(f"ID: {r[0]}")
    print(f"  Name: {r[1]}")
    print(f"  Ministry: {r[2]}")
    print(f"  Category: {r[3]}")
    print(f"  State: {r[4]}")
    print(f"  URL: {r[5]}")
    print(f"  Desc: {r[6][:140] if r[6] else 'None'}\n")

# Check all distinct state_or_ut values in unverified_programmes_archive
cur.execute("SELECT state_or_ut, COUNT(*) FROM unverified_programmes_archive GROUP BY state_or_ut ORDER BY COUNT(*) DESC")
state_counts = cur.fetchall()
print("\n--- Top States in unverified_programmes_archive ---")
for s, c in state_counts[:25]:
    print(f"  {s}: {c}")
