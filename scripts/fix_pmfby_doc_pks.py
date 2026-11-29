import sqlite3

SV_ID = "dbtbharat_central_schemes_pradhan_mantri_fasal_bima_yojna-v1"

FIXED_DOCS = [
    ("doc_pmfby_lpc_khatauni", "Land Possession Certificate (LPC) / Land Record (RoR / Khatauni)", 1),
    ("doc_pmfby_crop_sowing_dec", "Crop Sowing Certificate / Sowing Self-Declaration", 1),
    ("doc_pmfby_bank_passbook", "Bank Account Passbook / Details", 1)
]

for path in ['data/civix.db', 'd1/civix_d1.db']:
    con = sqlite3.connect(path)
    cur = con.cursor()
    # Delete any previously added dynamic uuid docs for PMFBY
    cur.execute("""
        DELETE FROM document_requirements
        WHERE scheme_version_id = ?
        AND document_type IN (
            'Land Possession Certificate (LPC) / Land Record (RoR / Khatauni)',
            'Crop Sowing Certificate / Sowing Self-Declaration',
            'Bank Account Passbook / Details'
        )
    """, (SV_ID,))

    for doc_id, dtype, mand in FIXED_DOCS:
        cur.execute("""
            INSERT OR REPLACE INTO document_requirements (
                id, scheme_version_id, document_type, is_mandatory,
                verification_status, requirement_stage, requirement_category
            ) VALUES (?, ?, ?, ?, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory')
        """, (doc_id, SV_ID, dtype, mand))

    con.commit()
    con.close()
    print(f"Synced deterministic document IDs on {path}")
