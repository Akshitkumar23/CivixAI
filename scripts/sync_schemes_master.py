#!/usr/bin/env python3
"""Sync the Python recommendation catalogue (schemes_master.csv) with the canonical
Frontend/Statutory catalogue (src/lib/schemes.json).

Canonical source: src/lib/schemes.json
Derived artefact: data/master/schemes_master.csv (consumed by services/ml_api)

Usage:
    python scripts/sync_schemes_master.py [--check]

Exit codes:
    0  CSV is in sync (or was successfully updated)
    1  CSV is out of sync and --check was passed
"""
from __future__ import annotations

import argparse
import csv
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
JSON_PATH = ROOT / "src" / "lib" / "schemes.json"
CSV_PATH = ROOT / "data" / "master" / "schemes_master.csv"

CSV_FIELDS = [
    "scheme_id", "scheme_name", "ministry", "scheme_level", "scheme_type",
    "scheme_category", "documents_required", "application_url", "benefit_description",
    "min_age", "max_age", "income_limit", "applicable_states", "special_conditions_required",
    "source_url", "benefit_type", "gender_eligibility", "caste_eligibility",
    "disability_required", "occupation_eligibility", "benefit_amount", "tags",
    "education_level_required", "urban_rural_eligibility", "marital_status_required",
    "employment_type_eligibility", "is_bpl_only", "application_deadline",
    "processing_time", "popularity_score", "is_scheme_active", "application_process",
]


def load_canonical() -> list[dict]:
    payload = json.loads(JSON_PATH.read_text(encoding="utf-8"))
    schemes = payload.get("schemes", [])
    if not schemes:
        raise SystemExit(f"No schemes found in {JSON_PATH}")
    return schemes


def load_csv_rows() -> list[dict]:
    if not CSV_PATH.exists():
        return []
    with CSV_PATH.open(newline="", encoding="utf-8") as handle:
        return list(csv.DictReader(handle))


def levels_for(scheme: dict) -> tuple[str, str]:
    eligibility = scheme.get("eligibility") or {}
    states = [s for s in (eligibility.get("states") or []) if s]
    is_state = bool(states) and "ALL" not in {s.upper() for s in states}
    level = "state" if is_state else "central"
    return level, level


def to_csv_row(scheme: dict) -> dict:
    eligibility = scheme.get("eligibility") or {}
    states = [s for s in (eligibility.get("states") or []) if s]
    level, scheme_type = levels_for(scheme)

    def number(value) -> str:
        return "" if value is None else str(value)

    row = {
        "scheme_id": scheme.get("id", ""),
        "scheme_name": scheme.get("name", ""),
        "ministry": scheme.get("ministry", "") or "",
        "scheme_level": level,
        "scheme_type": scheme_type,
        "scheme_category": scheme.get("category", "") or "",
        "documents_required": ", ".join(scheme.get("documentsRequired") or []),
        "application_url": scheme.get("applicationUrl", "") or "",
        "benefit_description": scheme.get("description", "") or "",
        "min_age": number(eligibility.get("minAge")),
        "max_age": number(eligibility.get("maxAge")),
        "income_limit": number(eligibility.get("maxIncome")),
        "applicable_states": ", ".join(states) if states else "ALL",
        "special_conditions_required": "",
        "source_url": scheme.get("applicationUrl", "") or "",
        "benefit_type": scheme.get("benefitType", "") or "scheme",
        "gender_eligibility": eligibility.get("genderEligibility", "all") or "all",
        "caste_eligibility": eligibility.get("casteEligibility", "all") or "all",
        "disability_required": "true" if eligibility.get("disabilityRequired") else "false",
        "occupation_eligibility": eligibility.get("occupationEligibility", "all") or "all",
        "benefit_amount": scheme.get("benefitAmount", "") or "",
        "tags": "",
        "education_level_required": "",
        "urban_rural_eligibility": "",
        "marital_status_required": "",
        "employment_type_eligibility": "",
        "is_bpl_only": "false",
        "application_deadline": "",
        "processing_time": "",
        "popularity_score": "5.0",
        "is_scheme_active": "true",
        "application_process": "",
    }
    return {field: row.get(field, "") for field in CSV_FIELDS}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Only verify; do not write")
    args = parser.parse_args()

    canonical = load_canonical()
    canonical_by_id = {s["id"]: s for s in canonical if s.get("id")}
    canonical_ids = set(canonical_by_id)

    rows = load_csv_rows()
    seen: set[str] = set()
    kept: list[dict] = []
    duplicates: list[str] = []
    stale: list[str] = []

    for row in rows:
        sid = (row.get("scheme_id") or "").strip()
        if not sid:
            continue
        if sid not in canonical_ids:
            stale.append(sid)
            continue
        if sid in seen:
            duplicates.append(sid)
            continue
        seen.add(sid)
        kept.append(row)

    missing = sorted(canonical_ids - seen)
    added_rows = [to_csv_row(canonical_by_id[sid]) for sid in missing]

    problems = []
    if missing:
        problems.append(f"{len(missing)} canonical schemes missing from CSV")
    if stale:
        problems.append(f"{len(stale)} stale CSV rows not present in canonical JSON")
    if duplicates:
        problems.append(f"{len(duplicates)} duplicate CSV rows")

    if problems:
        print("Scheme catalogue drift detected:")
        for problem in problems:
            print(f"  - {problem}")
        if missing:
            print("  Missing IDs:", ", ".join(missing[:10]), "..." if len(missing) > 10 else "")
        if stale:
            print("  Stale IDs:", ", ".join(stale[:10]))
        if duplicates:
            print("  Duplicate IDs:", ", ".join(sorted(set(duplicates))[:10]))
    else:
        print(f"Scheme catalogue is in sync ({len(canonical_ids)} schemes).")

    if args.check:
        return 1 if problems else 0

    if not problems:
        return 0

    with CSV_PATH.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=CSV_FIELDS, quoting=csv.QUOTE_MINIMAL)
        writer.writeheader()
        for row in kept:
            writer.writerow({field: row.get(field, "") for field in CSV_FIELDS})
        for row in added_rows:
            writer.writerow(row)

    print(f"Updated {CSV_PATH.relative_to(ROOT)}: added {len(added_rows)}, removed {len(stale)}, deduplicated {len(duplicates)}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())