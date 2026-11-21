import os
import sqlite3

conn = sqlite3.connect('data/civix.db')
cur = conn.cursor()

cur.execute("SELECT count(*) FROM programme_discovery WHERE benefit_summary = 'AVAILABLE_IN_SOURCE'")
print("Current AVAILABLE_IN_SOURCE count:", cur.fetchone()[0])

# Check if there's a backup file or if they have certain benefit summaries
cur.execute("SELECT benefit_summary, count(*) FROM programme_discovery GROUP BY benefit_summary ORDER BY count(*) DESC LIMIT 20")
for r in cur.fetchall():
    print(f"  {r[1]}: {r[0][:80] if r[0] else 'None'}")

# Check backups in data/
backups = [f for f in os.listdir('data') if f.endswith('.db')]
print("\nDB files in data/:", backups)

for b in backups:
    try:
        bconn = sqlite3.connect(os.path.join('data', b))
        bcur = bconn.cursor()
        bcur.execute("SELECT count(*) FROM programme_discovery WHERE benefit_summary = 'AVAILABLE_IN_SOURCE'")
        cnt = bcur.fetchone()[0]
        print(f"  {b}: AVAILABLE_IN_SOURCE count = {cnt}")
        bconn.close()
    except Exception as e:
        print(f"  {b}: {e}")

conn.close()
