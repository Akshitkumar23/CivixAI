"""
CIVIXAI — VERIFIED-ONLY SEED DATA EXPORTER
==========================================
Exports seed SQL for Cloudflare D1 from d1/civix_d1.db containing:
1. canonical_schemes (matching active verified schemes)
2. programme_discovery (strictly 133 active verified schemes)
3. schemes (135 certified schemes)
4. scheme_versions (178 records)
5. benefits (161 records)
6. document_requirements (492 records)
7. eligibility_rules (447 records)
8. historical_schemes_archive (2 records)
"""

import sqlite3
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
DB_PATH = ROOT_DIR / "d1" / "civix_d1.db"
SEED_SQL = ROOT_DIR / "d1" / "migrations" / "0002_seed_data.sql"

def escape_sql_val(val):
    if val is None:
        return "NULL"
    if isinstance(val, (int, float)):
        return str(val)
    if isinstance(val, bytes):
        return f"X'{val.hex()}'"
    s = str(val).replace("'", "''")
    return f"'{s}'"

def export_table(cur, table_name, f):
    cur.execute(f"SELECT * FROM {table_name}")
    rows = cur.fetchall()
    col_names = [d[0] for d in cur.description]
    cols_str = ", ".join([f'"{c}"' for c in col_names])

    print(f"Exporting {table_name}: {len(rows)} rows...")
    f.write(f"\n-- -----------------------------------------------------\n")
    f.write(f"-- TABLE: {table_name} ({len(rows)} rows)\n")
    f.write(f"-- -----------------------------------------------------\n")

    batch_size = 25
    for i in range(0, len(rows), batch_size):
        batch = rows[i:i + batch_size]
        values_list = []
        for row in batch:
            row_vals = ", ".join([escape_sql_val(v) for v in row])
            values_list.append(f"  ({row_vals})")
        values_str = ",\n".join(values_list)
        f.write(f"INSERT OR REPLACE INTO {table_name} ({cols_str}) VALUES\n{values_str};\n\n")

def main():
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    tables = [
        "canonical_schemes",
        "programme_discovery",
        "schemes",
        "scheme_versions",
        "benefits",
        "document_requirements",
        "eligibility_rules",
        "historical_schemes_archive"
    ]

    with open(SEED_SQL, "w", encoding="utf-8") as f:
        f.write("-- CIVIXAI — VERIFIED-ONLY SEED DATA FOR CLOUDFLARE D1\n")
        f.write("-- Generated for Verified-Only Scheme Database Policy (133 active, 2 historical)\n\n")
        for table in tables:
            try:
                export_table(cur, table, f)
            except Exception as e:
                print(f"Notice exporting {table}: {e}")

    conn.close()
    print(f"Wrote seed file: {SEED_SQL} (size: {SEED_SQL.stat().st_size / 1024 / 1024:.2f} MB)")

if __name__ == "__main__":
    main()
