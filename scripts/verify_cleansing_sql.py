import sqlite3

conn = sqlite3.connect('data/civix.db')
cur = conn.cursor()

queries = [
    ("SELECT count(*) FROM programme_discovery WHERE pipeline_status_text LIKE '%Deterministic official eligibility criteria%' OR description LIKE '%Deterministic official eligibility criteria%'",
     "Boilerplate in pipeline_status_text or description"),
    ("SELECT count(*) FROM programme_discovery WHERE description LIKE '%[Provisional Summary based on official metadata]%' OR provisional_summary LIKE '%[Provisional Summary based on official metadata]%'",
     "Provisional prefix in description or provisional_summary"),
    ("SELECT count(*) FROM programme_discovery WHERE benefit_summary = 'AVAILABLE_IN_SOURCE'",
     "Placeholder AVAILABLE_IN_SOURCE in benefit_summary"),
    ("SELECT count(*) FROM programme_discovery WHERE pipeline_status_text LIKE '%Deterministic%'",
     "Any residual Deterministic text in pipeline_status_text"),
    ("SELECT description_status, count(*) FROM programme_discovery GROUP BY description_status",
     "description_status breakdown"),
    ("SELECT pipeline_status_text, count(*) FROM programme_discovery WHERE pipeline_status_text IS NOT NULL GROUP BY pipeline_status_text",
     "pipeline_status_text breakdown")
]

print("=== EXACT SQL VERIFICATION PROOF ===")
for q, desc in queries:
    cur.execute(q)
    res = cur.fetchall()
    print(f"Query: {q}")
    print(f"Description: {desc}")
    print(f"Result: {res}\n")

conn.close()
