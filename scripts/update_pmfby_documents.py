import sqlite3
import json
import uuid

NEW_DOCS = [
    ("Land Possession Certificate (LPC) / Land Record (RoR / Khatauni)", 1),
    ("Crop Sowing Certificate / Sowing Self-Declaration", 1),
    ("Bank Account Passbook / Details", 1)
]

SV_ID = "dbtbharat_central_schemes_pradhan_mantri_fasal_bima_yojna-v1"

# 1. Update SQLite DBs
for path in ['data/civix.db', 'd1/civix_d1.db']:
    con = sqlite3.connect(path)
    cur = con.cursor()
    for dtype, mand in NEW_DOCS:
        cur.execute("SELECT id FROM document_requirements WHERE scheme_version_id = ? AND document_type = ?", (SV_ID, dtype))
        if not cur.fetchone():
            doc_id = str(uuid.uuid4())
            cur.execute("""
                INSERT INTO document_requirements (
                    id, scheme_version_id, document_type, is_mandatory,
                    verification_status, requirement_stage, requirement_category
                ) VALUES (?, ?, ?, ?, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory')
            """, (doc_id, SV_ID, dtype, mand))
            print(f"Added '{dtype}' to {path}")
    con.commit()
    con.close()

# 2. Update src/lib/schemes.json
with open("src/lib/schemes.json", "r", encoding="utf-8") as f:
    data = json.load(f)

for s in data["schemes"]:
    if s["id"] == "dbtbharat_central_schemes_pradhan_mantri_fasal_bima_yojna":
        docs = s.get("documentsRequired", [])
        for dtype, _ in NEW_DOCS:
            if dtype not in docs:
                docs.append(dtype)
        s["documentsRequired"] = docs
        print("Updated schemes.json PMFBY documentsRequired:", docs)

with open("src/lib/schemes.json", "w", encoding="utf-8") as f:
    json.dump(data, f, indent=2, ensure_ascii=False)
print("Saved src/lib/schemes.json")
