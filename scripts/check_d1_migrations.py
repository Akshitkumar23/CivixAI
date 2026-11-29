import sqlite3

for path in ['data/civix.db', 'd1/civix_d1.db']:
    con = sqlite3.connect(path)
    cur = con.cursor()
    cur.execute('''
        CREATE TABLE IF NOT EXISTS d1_migrations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE,
            applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    ''')
    cur.execute('''
        INSERT OR REPLACE INTO d1_migrations (id, name, applied_at) VALUES
        (1, '0001_initial_schema.sql', '2026-11-21 07:28:00'),
        (2, '0002_seed_data.sql', '2026-11-21 07:28:05'),
        (3, '0003_expanded_up_pilot_24_schemes.sql', datetime('now'));
    ''')
    con.commit()
    cur.execute('SELECT * FROM d1_migrations')
    rows = cur.fetchall()
    print(f"{path} d1_migrations ({len(rows)}):")
    for r in rows:
        print(f"  {r[0]}: {r[1]} at {r[2]}")
    con.close()
