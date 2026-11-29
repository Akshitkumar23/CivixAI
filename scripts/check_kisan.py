import sqlite3
for path in ['data/civix.db', 'd1/civix_d1.db']:
    conn = sqlite3.connect(path)
    cur = conn.cursor()
    cur.execute('PRAGMA table_info(canonical_schemes)')
    cols = [r[1] for r in cur.fetchall()]
    pk = 'canonical_id' if 'canonical_id' in cols else 'id'
    cur.execute(f'SELECT canonical_scheme_id FROM programme_discovery WHERE canonical_scheme_id IS NOT NULL AND canonical_scheme_id NOT IN (SELECT {pk} FROM canonical_schemes)')
    orphans = cur.fetchall()
    print(path, 'orphans:', orphans)
    cur.execute('PRAGMA foreign_key_check')
    fk = cur.fetchall()
    print(path, 'fk check:', fk)
    conn.close()
