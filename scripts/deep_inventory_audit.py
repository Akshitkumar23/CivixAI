import sqlite3
import json

conn = sqlite3.connect('data/civix.db')
cur = conn.cursor()

print("=== 1. Commercial Products ===")
cur.execute("SELECT programme_id, canonical_name, authority, classification_type, is_commercial FROM programme_discovery WHERE is_commercial = 1 OR classification_type = 'COMMERCIAL_PRODUCT'")
for r in cur.fetchall():
    print(" ", r)

print("\n=== 2. Administrative Services ===")
cur.execute("SELECT programme_id, canonical_name, authority, classification_type, is_administrative_service FROM programme_discovery WHERE is_administrative_service = 1 OR classification_type = 'ADMINISTRATIVE_SERVICE'")
for r in cur.fetchall():
    print(" ", r)

print("\n=== 3. Classification Types Breakdown ===")
cur.execute("SELECT classification_type, count(*), sum(case when is_welfare_scheme=1 then 1 else 0 end) FROM programme_discovery GROUP BY classification_type")
for r in cur.fetchall():
    print(f"  {r[0]}: {r[1]} total, {r[2]} welfare")

print("\n=== 4. Canonical Schemes - Source Record Count distribution ===")
cur.execute("SELECT source_record_count, count(*) FROM canonical_schemes GROUP BY source_record_count ORDER BY source_record_count DESC LIMIT 15")
for r in cur.fetchall():
    print(f"  source_record_count={r[0]}: {r[1]} canonical schemes")

print("\n=== 5. State / UT Attribution in Welfare Schemes ===")
cur.execute("""
SELECT 
    CASE 
        WHEN jurisdiction = 'CENTRAL' THEN 'CENTRAL'
        WHEN state_or_ut IS NOT NULL AND state_or_ut != '' THEN 'STATE_OR_UT_SET'
        ELSE 'UNSPECIFIED_STATE_OR_UT'
    END as grp,
    count(*)
FROM programme_discovery
WHERE classification_type = 'CITIZEN_WELFARE'
GROUP BY grp
""")
for r in cur.fetchall():
    print(f"  {r[0]}: {r[1]}")

print("\n=== 6. Boilerplate Description Count ===")
cur.execute("SELECT count(*) FROM programme_discovery WHERE description LIKE '%Deterministic official eligibility criteria%'")
print(f"  Boilerplate description count in programme_discovery: {cur.fetchone()[0]}")

cur.execute("SELECT count(*) FROM programme_discovery WHERE benefit_summary = 'AVAILABLE_IN_SOURCE'")
print(f"  AVAILABLE_IN_SOURCE benefit_summary count: {cur.fetchone()[0]}")

conn.close()
