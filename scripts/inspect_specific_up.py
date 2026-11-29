import sqlite3

conn = sqlite3.connect('data/civix.db')
cur = conn.cursor()

ids = [
    'state_up_uttar_pradesh_vridhavastha_pensi',
    'npi_mpss',
    'state_up_swami_vivekananda_yuva_sashaktikaran',
    'myscheme_mmkpy',
    'myscheme_upoaps',
    'npi_wpup'
]

for pid in ids:
    r = cur.execute("SELECT * FROM unverified_programmes_archive WHERE programme_id = ?", (pid,)).fetchone()
    if r:
        cols = [c[1] for c in cur.execute("PRAGMA table_info(unverified_programmes_archive)").fetchall()]
        print(f"=== FOUND: {pid} ===")
        for col, val in zip(cols, r):
            if val is not None:
                print(f"  {col}: {str(val)[:100]}")
    else:
        print(f"NOT FOUND: {pid}")
