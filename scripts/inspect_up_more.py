import sqlite3

conn = sqlite3.connect('data/civix.db')
cur = conn.cursor()

for pid in ['state_up_bc_sakhi_yojana', 'state_up_uttar_pradesh_shadi_anudan_yojan']:
    r = cur.execute("SELECT programme_id, canonical_name, authority, state_or_ut, benefit_summary, official_url FROM unverified_programmes_archive WHERE programme_id = ?", (pid,)).fetchone()
    print(r)
