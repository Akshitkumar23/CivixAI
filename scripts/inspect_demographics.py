import sqlite3

conn = sqlite3.connect("d1/civix_d1.db")
c = conn.cursor()

def show_fact(fact_key):
    print(f"\n=== FACT: {fact_key} ===")
    c.execute("""
        SELECT er.operator, er.expected_value, er.reason_code, s.id, s.canonical_name
        FROM eligibility_rules er
        JOIN scheme_versions sv ON sv.id = er.scheme_version_id
        JOIN schemes s ON s.id = sv.scheme_id AND sv.version_number = s.current_version_number
        WHERE er.fact_key = ?
    """, (fact_key,))
    for r in c.fetchall():
        if r[1] not in ('["all"]', '"all"', "['all']"):
            print(f"  [{r[0]}] {r[1]} ({r[2]}) -> {r[4]} ({r[3]})")

show_fact("person.age")
show_fact("person.gender")
show_fact("occupation.type")
