# Project Requirement Document (PRD): CivixAI Stabilization & Full Fix

## Overview
Completely stabilize and fix CivixAI so that all components (frontend, API routes, database, backend services, search, and eligibility workflows) run smoothly and reliably locally without crashing or failing.

## Tasks & Phases

### Phase 1: Full-Stack Discovery & Diagnostics
- [x] Task 1.1: Frontend & Next.js API audit (compile check, lint, API routes analysis, subprocess hack removal plan).
- [x] Task 1.2: Backend & Database audit (inspect `civix.db`, verify tables, examine FastAPI / ML services, evaluate venv).

### Phase 2: Core Backend & Database Stabilization
- [ ] Task 2.1: Add SQLite WAL mode, foreign keys, busy timeout to `services/core/database/connection.py`.
- [ ] Task 2.2: Fix legacy DB path in `services/ml/data_engine.py` to point to `data/civix.db`.
- [ ] Task 2.3: Ensure `google-generativeai` is in `requirements.txt` and installed in `.venv`.

### Phase 3: Next.js API Route Hardening & UI Fixes
- [ ] Task 3.1: Completely eliminate fragile RCE subprocess `spawn('python.exe', ['-c', ...])` in `src/app/api/programmes/*`.
- [ ] Task 3.2: Standardize backend URLs to `127.0.0.1:8000` to prevent Windows IPv6 ECONNREFUSED across all API routes.
- [ ] Task 3.3: Proxy admin review calls in `src/app/admin/review/page.tsx` through Next.js API routes instead of direct backend calls.
- [ ] Task 3.4: Fix query parameter binding (`?ministry`, `?state`) and page-reset logic in `src/app/programmes/page.tsx`.
- [ ] Task 3.5: Fix `AdaptiveQuestionnaire.tsx` to properly offer Classic mode fallback and handle offline backend cleanly.
- [ ] Task 3.6: Handle array vs string type in `src/app/scheme/[id]/page.tsx` for `documents_required`.

### Phase 4: Adversarial Testing & Empirical Verification
- [x] Task 4.1: Adversarial test suite covering SQL injection, boundary params, malformed inputs, and concurrency.
- [ ] Task 4.2: Verify complete local end-to-end integration and run full test suite with exit code 0.
