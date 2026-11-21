import sqlite3

conn = sqlite3.connect('data/civix.db')
cur = conn.cursor()

cur.execute("""
SELECT programme_id, canonical_name, authority, official_url, state_or_ut
FROM programme_discovery
WHERE classification_type = 'CITIZEN_WELFARE' 
  AND (jurisdiction = 'STATE' OR jurisdiction = 'UT')
  AND (state_or_ut IS NULL OR state_or_ut = '')
LIMIT 15
""")
for r in cur.fetchall():
    print(r)

conn.close()
