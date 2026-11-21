import sqlite3

d1_conn = sqlite3.connect('d1/civix_d1.db')
d1_cur = d1_conn.cursor()

civix_conn = sqlite3.connect('data/civix.db')
civix_cur = civix_conn.cursor()

civix_conn.execute("PRAGMA foreign_keys = OFF;")

# Sync canonical_schemes and programme_discovery
for table in ['canonical_schemes', 'programme_discovery']:
    print(f"Syncing {table} from d1/civix_d1.db to data/civix.db...")
    civix_cur.execute(f"DELETE FROM {table};")
    
    d1_cur.execute(f"PRAGMA table_info({table});")
    cols = [r[1] for r in d1_cur.fetchall()]
    cols_joined = ", ".join(f'"{c}"' for c in cols)
    placeholders = ", ".join("?" for _ in cols)
    
    d1_cur.execute(f"SELECT {cols_joined} FROM {table};")
    rows = d1_cur.fetchall()
    
    civix_cur.executemany(f"INSERT INTO {table} ({cols_joined}) VALUES ({placeholders});", rows)
    print(f"  Inserted {len(rows)} rows into {table}")

civix_conn.commit()
civix_conn.execute("PRAGMA foreign_keys = ON;")

for tbl in ['canonical_schemes', 'programme_discovery']:
    civix_cur.execute(f"PRAGMA foreign_key_check({tbl});")
    errs = civix_cur.fetchall()
    print(f"Table {tbl} FK errors: {len(errs)}")

d1_conn.close()
civix_conn.close()
print("Sync complete.")
