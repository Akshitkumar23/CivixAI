import sqlite3

conn = sqlite3.connect('data/civix.db')
cur = conn.cursor()

# Get the 458 programme_ids
backup_conn = sqlite3.connect('data/civix_pre_purification_phase12.db')
b_cur = backup_conn.cursor()
b_cur.execute("SELECT programme_id, canonical_name FROM programme_discovery WHERE benefit_summary = 'AVAILABLE_IN_SOURCE'")
targets = b_cur.fetchall()
backup_conn.close()

# Check which ones are in schemes table
in_schemes = []
for pid, cname in targets:
    cur.execute("""
        SELECT s.id, b.benefit_type, b.fixed_amount, b.max_amount, b.description
        FROM schemes s
        JOIN scheme_versions sv ON s.id = sv.scheme_id
        JOIN benefits b ON sv.id = b.scheme_version_id
        WHERE s.id = ?
    """, (pid,))
    rows = cur.fetchall()
    if rows:
        in_schemes.append((pid, cname, rows))

print(f"Target records matching schemes + benefits tables: {len(in_schemes)}")
for s in in_schemes[:5]:
    print(s[0], s[1], s[2])

conn.close()
