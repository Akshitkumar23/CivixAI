import sqlite3

conn = sqlite3.connect('data/civix.db')
cur = conn.cursor()

cur.execute("SELECT pipeline_status_text, count(*) FROM programme_discovery GROUP BY pipeline_status_text")
print("pipeline_status_text counts:")
for r in cur.fetchall():
    print(f"  {r[0]}: {r[1]}")

cur.execute("SELECT description_status, count(*) FROM programme_discovery GROUP BY description_status")
print("\ndescription_status counts:")
for r in cur.fetchall():
    print(f"  {r[0]}: {r[1]}")

conn.close()
