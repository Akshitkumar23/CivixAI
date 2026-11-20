# CivixAI State

## Current Phase
Phase 2: Full-Stack Stabilization & Hardening

## Active Wave
Wave 2: Parallel Implementation & Adversarial Verification
- Worker 1: Backend & DB Stabilizer (`gsd-executor`, `7bdaff30-54e6-4b8b-9ce0-fe740f8d97ef`)
  - Target: `services/core/database/connection.py`, `services/ml/data_engine.py`, `requirements.txt`, `.venv`
- Worker 2: Next.js API & Proxy Hardener (`gsd-executor`, `3cea299e-0520-4ba2-a8b1-66096f172ff0`)
  - Target: `src/app/api/programmes/**`, `src/app/api/check-eligibility/**`, `src/app/api/recommend/**`, `src/app/api/rag/**`, `src/app/admin/review/page.tsx`
- Worker 3: Frontend UI & Flow Stabilizer (`gsd-executor`, `6a1e522e-6444-441a-ae2f-a4a788d100aa`)
  - Target: `src/app/programmes/page.tsx`, `src/components/questionnaire/AdaptiveQuestionnaire.tsx`, `src/app/scheme/[id]/page.tsx`
- Worker 4: Adversarial QA & Security Tester (`gsd-verifier`, `040157b0-3012-4f70-a49c-3baa6963bf3d`)
  - Target: Independent black-box adversarial tests (`tests/adversarial_e2e_test.py`)

## Phase 1 Audit Summary (Completed)
1. TypeScript and Next.js builds succeed cleanly (`tsc --noEmit`, `next build`).
2. Primary database `data/civix.db` is healthy (57.5MB, 5,742 schemes, FTS5 indexed).
3. Identified critical RCE and fragile subprocess calls in `src/app/api/programmes/*`.
4. Hostname IPv6 mismatch (`localhost` vs `127.0.0.1`) causing ECONNREFUSED.
5. Missing WAL pragma and foreign keys in SQLite connection pool.
6. `google-generativeai` package missing in root environment.
7. UI issues with query params in `programmes/page.tsx` and questionnaire fallbacks.
