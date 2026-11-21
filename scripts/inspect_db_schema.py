import sqlite3

for db_path in ['data/civix.db', 'd1/civix_d1.db']:
    print(f"=== {db_path} ===")
    conn = sqlite3.connect(db_path)
    cur = conn.cursor()
    cur.execute("SELECT name, type FROM sqlite_master WHERE type IN ('table', 'view') ORDER BY name;")
    for row in cur.fetchall():
        try:
            cur.execute(f"SELECT count(*) FROM {row[0]}")
            cnt = cur.fetchone()[0]
            print(f"  {row[1]}: {row[0]} ({cnt} rows)")
        except Exception as e:
            print(f"  {row[1]}: {row[0]} (Error: {e})")
    conn.close()
