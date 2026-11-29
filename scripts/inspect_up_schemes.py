import sqlite3

conn = sqlite3.connect('data/civix.db')
cur = conn.cursor()

print("--- Inspecting unverified_programmes_archive for Uttar Pradesh ---")
cur.execute("""
    SELECT programme_id, canonical_name, ministry, category, state_or_ut, official_url, description
    FROM unverified_programmes_archive
    WHERE state_or_ut LIKE '%Uttar%' OR state_or_ut = 'UP'
       OR canonical_name LIKE '%Uttar Pradesh%' OR canonical_name LIKE '%UP %'
       OR programme_id LIKE '%uttar_pradesh%'
""")
up_archived = cur.fetchall()
print(f"Total UP records in unverified_programmes_archive: {len(up_archived)}")
for r in up_archived:
    print(f"ID: {r[0]}")
    print(f"  Name: {r[1]}")
    print(f"  Ministry: {r[2]}")
    print(f"  Category: {r[3]}")
    print(f"  State: {r[4]}")
    print(f"  URL: {r[5]}")
    print(f"  Desc: {r[6][:120] if r[6] else 'None'}\n")

print("\n--- Inspecting raw_discovery_records for Uttar Pradesh ---")
cur.execute("""
    SELECT source_registry_id, title, raw_metadata_json
    FROM raw_discovery_records
    WHERE title LIKE '%Uttar Pradesh%' OR raw_metadata_json LIKE '%Uttar Pradesh%'
    LIMIT 20
""")
raw_up = cur.fetchall()
print(f"Total raw UP records found: {len(raw_up)}")
for r in raw_up[:10]:
    print(f"Source: {r[0]} | Title: {r[1]}")
