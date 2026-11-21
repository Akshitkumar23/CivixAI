import sqlite3
from pathlib import Path

d1_dir = Path('.wrangler/state/v3/d1/miniflare-D1DatabaseObject')
sqlite_files = list(d1_dir.glob('*.sqlite'))
for f in sqlite_files:
    if f.name == 'metadata.sqlite':
        continue
    print(f"=== Checking {f.name} ===")
    conn = sqlite3.connect(f)
    cur = conn.cursor()
    cur.execute("PRAGMA foreign_key_check;")
    fk = cur.fetchall()
    cur.execute("PRAGMA integrity_check;")
    integrity = cur.fetchone()[0]
    print(f"  FK violations: {len(fk)}")
    print(f"  Integrity check: {integrity}")

    tables = [r[0] for r in cur.execute("SELECT name FROM sqlite_master WHERE type IN ('table', 'view')").fetchall()]
    print(f"  Total tables & views: {len(tables)}")
    for v in [
        'canonical_schemes',
        'programme_discovery',
        'schemes',
        'scheme_versions',
        'benefits',
        'document_requirements',
        'eligibility_rules',
        'rag_chunks',
        'citizen_welfare_catalog',
        'schemes_awaiting_verification',
        'employer_programmes_catalog',
        'institutional_grants_catalog',
        'administrative_services_catalog',
        'commercial_products_catalog'
    ]:
        if v in tables:
            cnt = cur.execute(f"SELECT count(*) FROM {v}").fetchone()[0]
            print(f"    {v}: {cnt:,} rows")
        else:
            print(f"    [MISSING] {v}")
    conn.close()
