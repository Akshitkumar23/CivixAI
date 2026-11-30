#!/usr/bin/env python3
"""Fail if the scheme catalogues drift apart.

Checks:
  1. Every scheme in src/lib/schemes.json exists in data/master/schemes_master.csv.
  2. The CSV contains no rows that are absent from the canonical JSON.
  3. If d1/civix_d1.db exists, its programme_discovery table matches the canonical IDs.
"""
from __future__ import annotations

import csv
import json
import sqlite3
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
JSON_PATH = ROOT / "src" / "lib" / "schemes.json"
CSV_PATH = ROOT / "data" / "master" / "schemes_master.csv"
D1_PATH = ROOT / "d1" / "civix_d1.db"


def main() -> int:
    schemes = json.loads(JSON_PATH.read_text(encoding="utf-8"))["schemes"]
    canonical_ids = {s["id"] for s in schemes if s.get("id")}

    failures: list[str] = []

    with CSV_PATH.open(newline="", encoding="utf-8") as handle:
        csv_ids = {(row.get("scheme_id") or "").strip() for row in csv.DictReader(handle)}
    csv_ids.discard("")

    missing_in_csv = sorted(canonical_ids - csv_ids)
    stale_in_csv = sorted(csv_ids - canonical_ids)
    if missing_in_csv:
        failures.append(f"{len(missing_in_csv)} schemes missing from schemes_master.csv, e.g. {missing_in_csv[:5]}")
    if stale_in_csv:
        failures.append(f"{len(stale_in_csv)} stale schemes in schemes_master.csv, e.g. {stale_in_csv[:5]}")

    if D1_PATH.exists():
        connection = sqlite3.connect(f"file:{D1_PATH}?mode=ro", uri=True)
        try:
            d1_ids = {row[0] for row in connection.execute("SELECT programme_id FROM programme_discovery")}
        finally:
            connection.close()
        missing_in_d1 = sorted(canonical_ids - d1_ids)
        stale_in_d1 = sorted(d1_ids - canonical_ids)
        if missing_in_d1:
            failures.append(f"{len(missing_in_d1)} schemes missing from d1 programme_discovery, e.g. {missing_in_d1[:5]}")
        if stale_in_d1:
            failures.append(f"{len(stale_in_d1)} stale schemes in d1 programme_discovery, e.g. {stale_in_d1[:5]}")

    if failures:
        print("Data consistency check failed:")
        for failure in failures:
            print(f"  - {failure}")
        print("Run `python scripts/sync_schemes_master.py` and regenerate the D1 seed.")
        return 1

    print(f"Data consistency OK: {len(canonical_ids)} canonical schemes across JSON, CSV and D1.")
    return 0


if __name__ == "__main__":
    sys.exit(main())