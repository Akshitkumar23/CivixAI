import sqlite3
import json
from urllib.parse import urlparse

conn = sqlite3.connect('data/civix.db')
cur = conn.cursor()

cur.execute("""
    SELECT programme_id, canonical_name, authority, ministry, department, official_url, category, beneficiary_type
    FROM programme_discovery
    WHERE classification_type = 'CITIZEN_WELFARE'
""")
cw_rows = cur.fetchall()

print("Non .gov.in / .nic.in URLs in CITIZEN_WELFARE:")
for r in cw_rows:
    domain = urlparse(r[5] or '').netloc.lower()
    if ':' in domain: domain = domain.split(':')[0]
    if not (domain.endswith('.gov.in') or domain.endswith('.nic.in')):
        print(f"ID: {r[0]}")
        print(f"  Name: {r[1]}")
        print(f"  Auth: {r[2]} | Min: {r[3]} | Dept: {r[4]}")
        print(f"  URL: {r[5]}")
        print(f"  Cat: {r[6]} | Ben: {r[7]}")
        print("-" * 50)

conn.close()
