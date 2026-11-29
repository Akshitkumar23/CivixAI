import sqlite3

for path in ['data/civix.db', 'd1/civix_d1.db']:
    conn = sqlite3.connect(path)
    cur = conn.cursor()
    cur.execute("PRAGMA table_info(canonical_schemes)")
    cols = [r[1] for r in cur.fetchall()]
    print(path, "canonical_schemes columns:", cols)
    conn.close()
