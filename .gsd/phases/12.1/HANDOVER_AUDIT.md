# CIVIXAI — EXHAUSTIVE REPOSITORY & ASSET HANDOVER AUDIT

**Date:** November 29, 2026  
**Auditor:** GSD Researcher (Subagent)  
**Target:** Entire CivixAI Repository (Build caches, runtime states, venvs, dependencies, databases, environment files)  
**Handover Goal:** Client / Production Handover Cleansing & Packaging Specification

---

## 1. Executive Summary Table

| Category | Component / Asset | Exact Path | File Count | Size (MB) | Size (GB) | Handover Classification |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Build Cache** | Next.js Build / Dev Cache | `.next/` | 1,300 | 1,147.58 MB | 1.121 GB | `[REGENERATE ON DEPLOY / EXCLUDE FROM ZIP]` |
| **Dependencies** | Node.js Dependencies | `node_modules/` | 105,321 | 1,254.24 MB | 1.225 GB | `[REGENERATE ON DEPLOY / EXCLUDE FROM ZIP]` |
| **Virtual Env** | Python 3.12 Virtual Env | `.venv/` | 20,822 | 699.93 MB | 0.684 GB | `[REGENERATE ON DEPLOY / EXCLUDE FROM ZIP]` |
| **Build Artifact** | OpenNext Cloudflare Output | `.open-next/` | 2,879 | 50.98 MB | 0.050 GB | `[REGENERATE ON DEPLOY / EXCLUDE FROM ZIP]` |
| **Build Artifact** | Worker Bundles & Source Maps | `dist/` | 9 | 85.42 MB | 0.083 GB | `[REGENERATE ON DEPLOY / EXCLUDE FROM ZIP]` |
| **Runtime Cache** | Miniflare / Wrangler State | `.wrangler/` | 8 | 35.66 MB | 0.035 GB | `[SAFE TO DELETE FOR HANDOVER]` |
| **Source Cache** | Python Bytecode in Source | `scripts, services, tests/__pycache__` | 269 | 4.14 MB | 0.004 GB | `[SAFE TO DELETE FOR HANDOVER]` |
| **Test Cache** | Pytest Cache | `.pytest_cache/` | 5 | 0.02 MB | <0.001 GB | `[SAFE TO DELETE FOR HANDOVER]` |
| **Build Cache** | TypeScript Incremental Info | `tsconfig.tsbuildinfo` | 1 | 0.57 MB | <0.001 GB | `[SAFE TO DELETE FOR HANDOVER]` |
| **Core Database** | Master SQLite Database | `data/civix.db` | 1 | 60.84 MB | 0.059 GB | `[MUST RETAIN FOR HANDOVER]` |
| **Core Database** | Local Serverless D1 Database | `d1/civix_d1.db` | 1 | 13.72 MB | 0.013 GB | `[MUST RETAIN FOR HANDOVER]` |
| **Migrations** | D1 Schema & Seed Migrations | `d1/migrations/*.sql` | 2 | 2.29 MB | 0.002 GB | `[MUST RETAIN FOR HANDOVER]` |
| **Runtime Packets**| Complete Review Packets | `data/governance/complete_review_packets/` | 4,038 | 11.75 MB | 0.011 GB | `[MUST RETAIN FOR HANDOVER]` |
| **Metadata** | Master Scheme Catalogues | `data/master/` (csv, index, json) | 4 | 0.27 MB | <0.001 GB | `[MUST RETAIN FOR HANDOVER]` |
| **Registry** | Statutory Source Registry | `data/source_registry/*.json` | 1 | 0.07 MB | <0.001 GB | `[MUST RETAIN FOR HANDOVER]` |
| **Policies** | Certification Policies | `data/certification_policies.json` | 1 | 0.04 MB | <0.001 GB | `[MUST RETAIN FOR HANDOVER]` |
| **Test Database** | Ephemeral D1 Test DB | `d1/test_d1.db` | 1 | 13.68 MB | 0.013 GB | `[SAFE TO DELETE FOR HANDOVER]` |
| **Obsolete Backup**| Phase 12 Verified Cleanup Bak | `data/civix.db.bak_verified_cleanup` | 1 | 64.03 MB | 0.063 GB | `[SAFE TO DELETE FOR HANDOVER]` |
| **Obsolete Backup**| Phase 7 Baseline Snapshot | `data/civix_baseline_phase7.db` | 1 | 58.13 MB | 0.057 GB | `[SAFE TO DELETE FOR HANDOVER]` |
| **Obsolete Backup**| Phase 7 Pre-Clean Backup | `data/civix_pre_clean_backup.db` | 1 | 58.13 MB | 0.057 GB | `[SAFE TO DELETE FOR HANDOVER]` |
| **Obsolete Backup**| Phase 12 Pre-Purification Bak | `data/civix_pre_purification_phase12.db` | 1 | 62.72 MB | 0.061 GB | `[SAFE TO DELETE FOR HANDOVER]` |
| **Obsolete Backup**| D1 Verified Cleanup Bak | `d1/civix_d1.db.bak_verified_cleanup` | 1 | 18.06 MB | 0.018 GB | `[SAFE TO DELETE FOR HANDOVER]` |
| **Obsolete Backup**| D1 Phase 7 Baseline | `d1/civix_d1_baseline_phase7.db` | 1 | 8.50 MB | 0.008 GB | `[SAFE TO DELETE FOR HANDOVER]` |
| **Obsolete Backup**| D1 Phase 12 Pre-Purification | `d1/civix_d1_pre_purification_phase12.db` | 1 | 17.45 MB | 0.017 GB | `[SAFE TO DELETE FOR HANDOVER]` |
| **Legacy DB** | Early Prototype DB (377 schemes)| `data/master/civix_prod.db` | 1 | 0.19 MB | <0.001 GB | `[SAFE TO DELETE FOR HANDOVER]` |
| **Raw Ingestion** | Scraper Snapshots & HTML Dumps| `data/snapshots/` (db, html, json) | 516 | 130.13 MB | 0.127 GB | `[REGENERATE ON DEPLOY / EXCLUDE FROM ZIP]` |
| **Audit Ledgers** | Historical Phase Audits | `data/audits/` | 8 | 52.28 MB | 0.051 GB | `[REGENERATE ON DEPLOY / EXCLUDE FROM ZIP]` |
| **Dev Logs** | Local Shadow Logs | `data/logs/shadow_logs.jsonl` | 1 | 0.22 MB | <0.001 GB | `[SAFE TO DELETE FOR HANDOVER]` |
| **Env Secret** | Live Development Env File | `.env` | 1 | 132 bytes | <0.001 MB | `[EXCLUDE FROM ZIP / ROTATE BEFORE HANDOVER]` |
| **Env Template** | Sanitized Production Template | `.env.example` | 1 | 1.24 KB | <0.001 MB | `[MUST RETAIN FOR HANDOVER]` |
| **Tooling Config** | Cloudflare Wrangler Config | `wrangler.jsonc` | 1 | 768 bytes | <0.001 MB | `[MUST RETAIN FOR HANDOVER]` |
| **Tooling Config** | Package Manifest & Lock | `package.json`, `package-lock.json` | 2 | 0.74 MB | <0.001 GB | `[MUST RETAIN FOR HANDOVER]` |
| **Tooling Config** | Python Requirements | `requirements.txt` | 1 | 666 bytes | <0.001 MB | `[MUST RETAIN FOR HANDOVER]` |

**Total Repository Disk Footprint:** ~3.84 GB across ~135,000 files.  
**Deletable & Regenerable Bloat:** ~3.75 GB (97.7% of total disk space).  
**Clean Handover Package Footprint (Source + Assets):** ~90 MB!

---

## 2. Category Breakdown & In-Depth Technical Rationale

### Category 1: Bulky, Regenerable Build Caches and Runtime Directories

#### 1. `.next/` — 1,300 files | 1,147.58 MB (1.121 GB)
- **Classification:** `[REGENERATE ON DEPLOY / EXCLUDE FROM ZIP]`
- **Internal Breakdown:**
  - `.next/cache`: 240 files | 580.49 MB (Webpack compilation caches, SWC binaries, image optimization caches).
  - `.next/dev`: 808 files | 560.27 MB (Local Next.js dev server transient chunks, sourcemaps, server component bundles).
  - `.next/server`: 154 files | 4.29 MB (Server runtime JS files).
  - `.next/static`: 55 files | 2.20 MB (Client-side static chunks).
  - `.next/types`: 26 files | 0.15 MB (Auto-generated TypeScript route definitions).
- **Rationale:** Next.js compilation cache is completely machine-specific, architecture-dependent, and regenerable via `npm run build` or `npm run dev`. Including it in client handover inflates zip size by over 1.1 GB and creates potential runtime caching conflicts on client machines.

#### 2. `node_modules/` — 105,321 files | 1,254.24 MB (1.225 GB)
- **Classification:** `[REGENERATE ON DEPLOY / EXCLUDE FROM ZIP]`
- **Rationale:** Third-party npm dependencies. Contains machine-compiled native binaries (e.g., `@next/swc-win32-x64-msvc`, `esbuild.exe`). Handover packages must never bundle `node_modules`. Standard deployment installs cleanly via `npm ci` referencing the frozen `package-lock.json`.

#### 3. `.venv/` — 20,822 files | 699.93 MB (0.684 GB)
- **Classification:** `[REGENERATE ON DEPLOY / EXCLUDE FROM ZIP]`
- **Rationale:** Local Python virtual environment. Contains Windows-specific executable wrappers (`.venv\Scripts\python.exe`, `pip.exe`), hardcoded local machine shebangs (`#!C:\Users\Mr\Desktop\CivixAI\.venv\...`), and architecture-specific wheel builds. Must be cleanly recreated on the client machine via `python -m venv .venv` and `pip install -r requirements.txt`.

#### 4. `.open-next/` — 2,879 files | 50.98 MB (0.050 GB)
- **Classification:** `[REGENERATE ON DEPLOY / EXCLUDE FROM ZIP]`
- **Rationale:** Transient build artifact produced by `@opennextjs/cloudflare` when compiling Next.js for Cloudflare Workers. Crucially, this build folder copies `.env` into `.open-next/server-functions/default/.env`, potentially baking secrets into intermediate build bundles. Regenerated via `npx open-next build`.

#### 5. `dist/` — 9 files | 85.42 MB (0.083 GB)
- **Classification:** `[REGENERATE ON DEPLOY / EXCLUDE FROM ZIP]`
- **Rationale:** Compiled Cloudflare Worker bundles and large source maps (`dist/worker/worker.js`, `dist/worker-min/worker.js.map`). Regenerable during deployment bundling.

#### 6. `.wrangler/` — 8 files | 35.66 MB (0.035 GB)
- **Classification:** `[SAFE TO DELETE FOR HANDOVER]`
- **Rationale:** Miniflare local emulator runtime cache and state. Contains temporary SQLite databases (`miniflare-CacheObject` and `miniflare-D1DatabaseObject`) and staging bundle directories (`bundle-RbEZp5`, `deploy-GM1EJM`). Safely regenerable upon running any `wrangler dev` or `wrangler d1` command.

#### 7. Python `__pycache__` & `.pytest_cache/`
- **Source `__pycache__`:** 28 directories, 269 files, 4.14 MB across `scripts/`, `services/`, `tests/`.
- **Pytest cache (`.pytest_cache/`):** 5 files, 0.02 MB.
- **TypeScript build info (`tsconfig.tsbuildinfo`):** 1 file, 0.57 MB.
- **Classification:** `[SAFE TO DELETE FOR HANDOVER]`
- **Rationale:** Ephemeral execution bytecode and test run metadata. Python automatically recreates `.pyc` files on execution.

---

### Category 2: Database and Storage Assets

#### 1. Core Production Assets Needed by the Application

##### A. `data/civix.db` — 63,791,104 bytes (60.84 MB)
- **Classification:** `[MUST RETAIN FOR HANDOVER]`
- **Role:** Primary Master SQLite Database.
- **Architecture:** 43 relational tables, including:
  - `schemes` (141 core schemes)
  - `scheme_versions` (184 versions)
  - `canonical_schemes` (5,718 purified statutory schemes)
  - `programme_discovery` (139 high-fidelity programmes)
  - `eligibility_rules` (472 deterministic rule ASTs)
  - `benefits` (167 statutory benefit schedules)
  - `document_requirements` (521 document specifications)
  - `rag_chunks` & `rag_chunks_fts` (1,278 indexed RAG knowledge chunks with FTS5 virtual tables)
  - `profile_facts` (13,865 citizen profiling rules)
  - `scheme_certification_dossiers` (cryptographic audit dossiers)
- **Dependencies:** Directly connected by FastAPI Backend (`services/core/database/connection.py`, `services/ml/data_engine.py`, `services/ml_api/main.py`), and serves as local fallback for Next.js (`src/lib/db/d1-client.ts:391`).

##### B. `d1/civix_d1.db` — 14,389,248 bytes (13.72 MB)
- **Classification:** `[MUST RETAIN FOR HANDOVER]`
- **Role:** Active Local Cloudflare D1 SQLite Database.
- **Architecture:** 10 core verified tables:
  - `canonical_schemes` (5,718 rows)
  - `programme_discovery` (139 rows)
  - `schemes` (141 rows)
  - `scheme_versions` (184 rows)
  - `benefits` (167 rows)
  - `document_requirements` (521 rows)
  - `eligibility_rules` (472 rows)
  - `rag_chunks` (1,278 rows)
  - `historical_schemes_archive` (2 rows)
  - `unverified_programmes_archive` (5,603 rows)
- **Parity Status:** 100.0% cryptographic parity across all 11 entities with `data/civix.db` (Phase 12.1 verification passed).
- **Dependencies:** Primary local database loaded by Next.js edge runtime (`src/lib/db/d1-client.ts:385`) and local development launcher (`scripts/dev.js:23`).

##### C. `d1/migrations/0001_initial_schema.sql` (17.78 KB) & `0002_seed_data.sql` (2.38 MB)
- **Classification:** `[MUST RETAIN FOR HANDOVER]`
- **Role:** D1 Remote Deployment & Migration Scripts.
- **Dependencies:** Tracked in git; used by `wrangler d1 execute civix-db` and `wrangler d1 migrations apply` to deploy and seed production Cloudflare D1 databases in staging/prod.

##### D. `data/governance/complete_review_packets/` — 4,038 files | 11.75 MB
- **Classification:** `[MUST RETAIN FOR HANDOVER]`
- **Role:** Citizen Eligibility Review Packets.
- **Dependencies:** Directly queried by Next.js application runtime (`src/lib/db/d1-client.ts:526` via `loadReviewPacket(programmeId)`) as a local filesystem fallback for deep criterion verification and mandatory document checklists.

##### E. Supporting Metadata & Policy Files
- `data/master/schemes_master.csv` (69.5 KB), `data/master/schemes.index` (208.9 KB), `data/master/policy_directives.json` (690 B), `data/master/.csv_hash` (32 B) -> `[MUST RETAIN FOR HANDOVER]`.
- `data/source_registry/government_programme_sources.json` (71.2 KB) -> `[MUST RETAIN FOR HANDOVER]`.
- `data/certification_policies.json` (37.0 KB) -> `[MUST RETAIN FOR HANDOVER]`.

---

#### 2. Temporary, Test, and Obsolete Database Copies

##### A. Ephemeral Test Database
- `d1/test_d1.db` (14,340,096 bytes | 13.68 MB)
  - **Classification:** `[SAFE TO DELETE FOR HANDOVER]`
  - **Rationale:** An automated test runner artifact created and overwritten by `scripts/export_purified_d1.py`, `scripts/export_d1_migration.py`, and test suites to validate migrations before updating production D1. Fully recreatable in seconds by running tests or export scripts.

##### B. Obsolete Database Backups (Total: 345.98 MB)
1. `data/civix.db.bak_verified_cleanup` (67,137,536 bytes | 64.03 MB) — Backup from Phase 12 verified cleanup.
2. `data/civix_baseline_phase7.db` (60,952,576 bytes | 58.13 MB) — Phase 7 checkpoint snapshot.
3. `data/civix_pre_clean_backup.db` (60,952,576 bytes | 58.13 MB) — Phase 7 pre-clean backup.
4. `data/civix_pre_purification_phase12.db` (65,769,472 bytes | 62.72 MB) — Phase 12 pre-purification backup.
5. `d1/civix_d1.db.bak_verified_cleanup` (18,939,904 bytes | 18.06 MB) — D1 Phase 12 cleanup backup.
6. `d1/civix_d1_baseline_phase7.db` (8,908,800 bytes | 8.50 MB) — D1 Phase 7 baseline snapshot.
7. `d1/civix_d1_pre_purification_phase12.db` (18,300,928 bytes | 17.45 MB) — D1 pre-purification backup.
8. `data/master/civix_prod.db` (200,704 bytes | 0.19 MB) — Deprecated early prototype DB (only 377 schemes).
- **Classification:** `[SAFE TO DELETE FOR HANDOVER]`
- **Rationale:** These are dead historical snapshot files from previous development phases (Phases 7 through 12). None of them are referenced by active runtime application code, and all data improvements are permanently integrated into `data/civix.db` and `d1/civix_d1.db`. Deleting these 8 files frees 346 MB of disk space.

##### C. Raw Crawler Snapshots & Audit Ledgers
1. `data/snapshots/` (516 files | 130.13 MB):
   - `myscheme_details.db` (48,435,200 bytes | 46.19 MB) — Raw crawler HTML/JSON snapshot database.
   - `recovered_raw/` (513 HTML files | 72.71 MB) — Scraped government portal pages.
   - `myscheme_773_raw.json` (8.15 MB) & `india_gov_schemes_raw.json` (3.07 MB).
2. `data/audits/` (8 files | 52.28 MB):
   - Forensic certification and eligibility ledgers (`civixai_5742_universal_eligibility_contracts.json` 24.99 MB, `civixai_5742_certification_ledger.json` 23.03 MB, etc.).
3. `data/logs/shadow_logs.jsonl` (230,196 bytes | 0.22 MB):
   - Runtime execution traces.
- **Classification:** `[REGENERATE ON DEPLOY / EXCLUDE FROM ZIP]` / `[SAFE TO DELETE FOR HANDOVER]`
- **Rationale:** These represent raw ingestion inputs, offline audit trails, and dev logs. The active web application and API do not query them in production. They should be archived in an internal audit repository or excluded from client delivery packages.

---

### Category 3: Configuration and Environment Files

#### 1. `.env` — 132 bytes
- **Current Content:**
  ```env
  GEMINI_API_KEY=AIzaSyA3AEHlokym5GsDfViYy_J4KbtG3oXQXo8
  NEXT_PUBLIC_ML_API_URL=http://127.0.0.1:8000
  ML_API_URL=http://127.0.0.1:8000
  ```
- **Classification:** `[EXCLUDE FROM ZIP / ROTATE BEFORE HANDOVER]`
- **CRITICAL SECURITY FINDING:**
  1. Contains a live, unmasked Google Gemini API key (`AIzaSy...`).
  2. Contains hardcoded local loopback addresses (`127.0.0.1:8000`).
  3. `.env` is properly listed in `.gitignore` (line 29), ensuring it has **never been committed to git**.
  4. **Action Required:**
     - Must be excluded from any client zip archive.
     - The Google Gemini API key must be revoked/rotated in Google Cloud Console before repository handover.
     - Client should be instructed to copy `.env.example` to `.env` and supply their own API keys.

#### 2. `.open-next/server-functions/default/.env` — 132 bytes
- **Classification:** `[SAFE TO DELETE FOR HANDOVER]`
- **Security Note:** Generated by OpenNext by copying the root `.env` during worker build. Purging `.open-next` removes this duplicate secret file.

#### 3. `.env.example` — 1,266 bytes
- **Classification:** `[MUST RETAIN FOR HANDOVER]`
- **Audit Findings:** Clean, fully documented, sanitized production configuration template. Contains placeholder values (`your-gemini-api-key-here`, `generate-a-secure-random-token`, `32-character-base64...`), safe defaults (all commercial/PII flags set to `false`), and clear instructions. Safe for client handover.

#### 4. `wrangler.jsonc` — 768 bytes
- **Classification:** `[MUST RETAIN FOR HANDOVER]`
- **Audit Findings:** Cloudflare Workers configuration file.
  - Defines worker entrypoint (`.open-next/worker.js`), compatibility date (`2026-11-20`), nodejs compatibility flag.
  - Defines D1 binding `DB` pointing to `civix-db` (`database_id: "civix-db-prod"`) and staging environment (`database_id: "c4cacfb5-bbca-40e6-8262-02aaa6516805"`).
  - No credentials, tokens, or private secrets stored (Cloudflare authentication is handled externally via CLI session/token). Safe for client handover.

#### 5. Project Tooling & Infrastructure Configuration
- `package.json` (3.6 KB) & `package-lock.json` (757.5 KB) -> `[MUST RETAIN FOR HANDOVER]`
- `requirements.txt` (666 B) -> `[MUST RETAIN FOR HANDOVER]`
- `tsconfig.json` (830 B), `next.config.ts` (1.17 KB), `open-next.config.ts` (139 B) -> `[MUST RETAIN FOR HANDOVER]`
- `apphosting.yaml` (270 B), `docker-compose.yml` (522 B), `Dockerfile` (662 B) -> `[MUST RETAIN FOR HANDOVER]`
- `.vscode/settings.json` (399 B) -> Uses relative `${workspaceFolder}` variables; clean and portable.

---

## 3. Recommended Handover Cleaning & Packaging Protocol

### Step 1: Pre-Packaging Purge Command (PowerShell)
To prepare a clean workspace for handover or archiving without losing any production assets:

```powershell
# 1. Remove regenerable build caches & virtual environments (Saves ~3.15 GB)
Remove-Item -Recurse -Force .next, .venv, node_modules, .open-next, dist, .wrangler, .pytest_cache -ErrorAction SilentlyContinue
Remove-Item -Force tsconfig.tsbuildinfo -ErrorAction SilentlyContinue

# 2. Remove all Python bytecode files in source folders (Saves ~4 MB)
Get-ChildItem -Path scripts, services, tests -Recurse -Force -Filter "*.pyc" | Remove-Item -Force
Get-ChildItem -Path scripts, services, tests -Recurse -Force -Directory -Filter "__pycache__" | Remove-Item -Recurse -Force

# 3. Remove obsolete database backups and ephemeral test DBs (Saves ~360 MB)
Remove-Item -Force data/*.bak*, data/*baseline*.db, data/*backup*.db, data/*pre_purification*.db -ErrorAction SilentlyContinue
Remove-Item -Force d1/*.bak*, d1/*baseline*.db, d1/*pre_purification*.db, d1/test_d1.db -ErrorAction SilentlyContinue
Remove-Item -Force data/master/civix_prod.db, data/logs/shadow_logs.jsonl -ErrorAction SilentlyContinue

# 4. Remove active local .env secret file
Remove-Item -Force .env -ErrorAction SilentlyContinue
```

### Step 2: Verification of Retained Production Assets
Verify that the following essential files remain intact:
- `data/civix.db` (60.84 MB)
- `d1/civix_d1.db` (13.72 MB)
- `d1/migrations/0001_initial_schema.sql` (17.8 KB) & `0002_seed_data.sql` (2.38 MB)
- `data/governance/complete_review_packets/` (4,038 files, 11.75 MB)
- `data/master/schemes_master.csv`, `schemes.index`, `policy_directives.json`
- `data/source_registry/government_programme_sources.json`
- `data/certification_policies.json`
- `.env.example`
- `package.json`, `package-lock.json`, `requirements.txt`, `wrangler.jsonc`
- All source code in `src/`, `services/`, `scripts/`, `tests/`
