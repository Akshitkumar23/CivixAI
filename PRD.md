# Project Requirement Document (PRD): CivixAI Stabilization & Full Fix

## Overview
Completely stabilize and fix CivixAI so that all components (frontend, API routes, database, backend services, search, and eligibility workflows) run smoothly and reliably locally without crashing or failing, and establish Cloudflare D1 as the native primary serverless database.

## Tasks & Phases

### Phase 1: Full-Stack Discovery & Diagnostics
- [x] Task 1.1: Frontend & Next.js API audit (compile check, lint, API routes analysis, subprocess hack removal plan).
- [x] Task 1.2: Backend & Database audit (inspect `civix.db`, verify tables, examine FastAPI / ML services, evaluate venv).

### Phase 2: Core Backend & Database Stabilization
- [x] Task 2.1: Add SQLite WAL mode, foreign keys, busy timeout to `services/core/database/connection.py`.
- [x] Task 2.2: Fix legacy DB path in `services/ml/data_engine.py` to point to `data/civix.db`.
- [x] Task 2.3: Ensure `google-generativeai` is in `requirements.txt` and installed in `.venv`.

### Phase 3: Next.js API Route Hardening & UI Fixes
- [x] Task 3.1: Completely eliminate fragile RCE subprocess `spawn('python.exe', ['-c', ...])` in `src/app/api/programmes/*`.
- [x] Task 3.2: Standardize backend URLs to `127.0.0.1:8000` to prevent Windows IPv6 ECONNREFUSED across all API routes.
- [x] Task 3.3: Proxy admin review calls in `src/app/admin/review/page.tsx` through Next.js API routes instead of direct backend calls.
- [x] Task 3.4: Fix query parameter binding (`?ministry`, `?state`) and page-reset logic in `src/app/programmes/page.tsx`.
- [x] Task 3.5: Fix `AdaptiveQuestionnaire.tsx` to properly offer Classic mode fallback and handle offline backend cleanly.
- [x] Task 3.6: Handle array vs string type in `src/app/scheme/[id]/page.tsx` for `documents_required`.

### Phase 4: Adversarial Testing & Empirical Verification
- [x] Task 4.1: Adversarial test suite covering SQL injection, boundary params, malformed inputs, and concurrency.
- [x] Task 4.2: Verify complete local end-to-end integration and run full test suite with exit code 0.

### Phase 5: Cloudflare D1 Architecture & Edge Query Engine
- [x] Task 5.1: Configure `wrangler.jsonc` with Cloudflare D1 database binding (`DB`).
- [x] Task 5.2: Create migration generator `scripts/export_d1_migration.py` and export clean D1 SQL migrations with covering indexes.
- [x] Task 5.3: Build unified edge database client `src/lib/db/d1-client.ts` for Next.js API routes.
- [x] Task 5.4: Benchmark query performance (<20ms across 5,742 schemes) and verify adversarial security on D1 queries.

### Phase 6: Scheme Data Audit, Cleansing & Normalization
- [x] Task 6.1: Audit all 5,742 schemes across `programme_discovery`, `schemes`, and relational tables for malformed JSON, raw HTML, corrupted encodings, or mock entries.
- [x] Task 6.2: Build and run automated normalization and cleansing script (`scripts/clean_and_normalize_schemes.py`) to sanitize text, normalize ministries/states, and fix JSON fields.
- [x] Task 6.3: Author and execute data quality test suite (`tests/test_scheme_data_quality.py`) with 100% pass verification.
- [x] Task 6.4: Re-export updated, normalized Cloudflare D1 migrations (`d1/migrations/0001_initial_schema.sql`, `0002_seed_data.sql`).

### Phase 7: Primary Serverless D1 Adoption & Development Tooling
- [x] Task 7.1: Configure package.json with wrangler and serverless D1 scripts (`d1:migrate`, `d1:seed`, `d1:shell`, `d1:export`).
- [x] Task 7.2: Update `d1-client.ts` to strictly prioritize the serverless D1 database (`d1/civix_d1.db`).
- [x] Task 7.3: Verify complete standalone serverless operation without requiring background Python backend (44/44 tests passed).
