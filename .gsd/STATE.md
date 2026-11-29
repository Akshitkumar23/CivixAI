# CIVIXAI — CURRENT PROJECT STATE

## Current Phase: Phase 13 — Uttar Pradesh Pilot Expansion & Full System Parity
- **Status**: COMPLETED_AND_VERIFIED
- **Core Milestone**: Expanded Uttar Pradesh state coverage from 6 to 24 verified statutory welfare schemes, perfectly preserved all 133 Central Government schemes with zero drift, and restricted state selection across the pilot strictly to Uttar Pradesh without brittle hardcoding.

## Key Empirical Metrics:
- **Active Verified Schemes**: Exactly **157** (133 Central Government + 24 Uttar Pradesh State).
- **Certified Schemes Table**: **159** (157 active + 2 historical archive: PMVVY and Begum Hazrat Mahal).
- **Unverified Archived Programmes**: **5,585** preserved in `unverified_programmes_archive`.
- **Total Preserved Corpus Volume**: **5,742** records ($157 + 5,585 = 5,742$).
- **Foreign Key Errors**: Exactly **0** violations across `data/civix.db` and `d1/civix_d1.db`.
- **Central Scheme Baseline**: Exactly 133 active records preserved bit-for-bit.
- **Pilot State Selector**: Cleanly restricted to `Uttar Pradesh` across eligibility forms, questionnaire, chatbot normalization, and validation schemas.
- **Static Dataset Parity**: `src/lib/schemes.json` synchronized with all 157 schemes.
- **D1 Migration Artifact**: `d1/migrations/0003_expanded_up_pilot_24_schemes.sql` generated with 230 statements for Cloudflare D1.

## Test & Build Verification Proof:
- **Pytest**: 130 PASSED, 2 skipped, 0 failed in 23.16s (`.venv\Scripts\pytest -q`).
- **TypeScript Typecheck**: 0 errors (`npm run typecheck` / `tsc --noEmit`).
- **Next.js Production Build**: All 21 routes compiled successfully (`npm run build`).
- **4 Core Citizen Journeys (TypeScript)**: 4/4 PASSED (`node scripts/test_ts_journeys.mjs`).
- **4 Core Citizen Journeys (Python)**: 6/6 PASSED (`pytest tests/test_hackathon_four_journeys.py`).
