import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import sqlite3
from services.core.rules.engine import EligibilityEngine

conn = sqlite3.connect('d1/civix_d1.db')
c = conn.cursor()
c.execute("""
    SELECT sv.id FROM schemes s
    JOIN scheme_versions sv ON sv.scheme_id = s.id AND sv.version_number = s.current_version_number
    WHERE s.id = 'dbtbharat_central_schemes_pm_street_vendor_atmanirbhar_nidhi_pm_svanidhi'
""")
vid = c.fetchone()[0]
c.execute('SELECT fact_key, operator, expected_value, mandatory, reason_code, verification_status FROM eligibility_rules WHERE scheme_version_id = ?', (vid,))
rules = [dict(sqlite3.Row(c, r)) for r in c.fetchall()]

profile = {'occupation.type': 'street_vendor', 'person.age': 32, 'location.area_type': 'urban'}
eng = EligibilityEngine()
res = eng.evaluate_rules_list(rules, profile)
print('PM SVANidhi Status:', res.status)
print('Matched:', [r.fact_key for r in res.matched_rules])
print('Failed:', [(r.fact_key, r.message) for r in res.failed_rules])
print('Unknown:', [(r.fact_key, r.message) for r in res.unknown_rules])
