import sqlite3

conn = sqlite3.connect('data/civix.db')
cur = conn.cursor()

cur.execute("""
    SELECT programme_id, canonical_name, authority, ministry, department, category, official_url, description
    FROM unverified_programmes_archive
    WHERE state_or_ut = 'Uttar Pradesh'
    ORDER BY canonical_name ASC
""")
up_schemes = cur.fetchall()
print(f"Total Uttar Pradesh schemes: {len(up_schemes)}\n")

for i, r in enumerate(up_schemes, 1):
    print(f"[{i}] {r[0]}")
    print(f"    Name: {r[1]}")
    print(f"    Category: {r[5]}")
    print(f"    Authority/Dept: {r[2]} / {r[4]}")
    print(f"    URL: {r[6]}")
    print(f"    Desc: {r[7][:120] if r[7] else 'None'}\n")
