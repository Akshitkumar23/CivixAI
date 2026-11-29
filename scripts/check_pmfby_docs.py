import sqlite3

for path in ['data/civix.db', 'd1/civix_d1.db']:
    con = sqlite3.connect(path)
    cur = con.cursor()
    cur.execute("""
        SELECT dr.id, dr.document_type, dr.is_mandatory, dr.requirement_category
        FROM document_requirements dr
        JOIN scheme_versions sv ON dr.scheme_version_id = sv.id
        WHERE sv.scheme_id = 'dbtbharat_central_schemes_pradhan_mantri_fasal_bima_yojna'
    """)
    rows = cur.fetchall()
    print(f"{path} docs ({len(rows)}):")
    for r in rows:
        print(f"  {r[0]}: {r[1]} (mandatory={r[2]}, cat={r[3]})")
    con.close()
