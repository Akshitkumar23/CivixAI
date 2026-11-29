# CivixAI — Exhaustive Repository Handover Audit
## Audit Scope: Test Suites, Benchmarks, Scripts, Configurations & Test Databases

---

### Executive Summary

An exhaustive, ground-up audit was conducted across the entire CivixAI repository to identify and categorize all test files, test fixtures, test reports, benchmarks, inspection scripts, ETL utilities, configuration files, and database replicas. The goal is to provide a clean, production-ready codebase for client/user handover while stripping away redundant scratch scripts, obsolete development tests, and over **300 MB** of historical database backup files.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                                REPOSITORY DISK SUMMARY                                 │
├───────────────────────────────┬──────────────┬────────────────────────┬────────────────┤
│ Category                      │ File Count   │ Disk Size (Bytes)      │ Disk Size (MB) │
├───────────────────────────────┼──────────────┼────────────────────────┼────────────────┤
│ 1. Core Tests (`tests/`)      │ 10 files     │ 182,841 B              │ ~0.17 MB       │
│ 2. Python Test Bytecode       │ 21 files     │ 912,858 B              │ ~0.87 MB       │
│ 3. Repository Scripts         │ 64 files     │ 516,824 B              │ ~0.49 MB       │
│ 4. Scripts Bytecode           │ 11 files     │ 148,394 B              │ ~0.14 MB       │
│ 5. Pytest Cache Artifacts     │ 4 files      │ 16,306 B               │ ~0.02 MB       │
│ 6. Test & Backup Databases    │ 9 files      │ 315,502,592 B          │ 300.89 MB      │
├───────────────────────────────┼──────────────┼────────────────────────┼────────────────┤
│ TOTAL AUDITED ARTIFACTS       │ 119 files    │ 317,279,815 B          │ 302.58 MB      │
└───────────────────────────────┴──────────────┴────────────────────────┴────────────────┘
```

#### Key Handover Takeaway:
* **Immediate Safe Deletions:** Deleting the 9 backup/test databases, 43 scratch/inspection scripts, 2 obsolete phase tests, and cached bytecode frees **~302 MB** with zero impact on production runtimes (`Next.js` and `FastAPI`).
* **Active Production Runtimes Preserved:** `data/civix.db` (60.84 MB) and `d1/civix_d1.db` (13.72 MB) are the sole active databases required.
* **Core Test Suite:** 7 rigorous regression and security suites (129 passing test cases) must be retained to maintain ongoing code and data quality.

---

### 1. `tests/` Directory Audit (10 Files | 182,841 Bytes)

The `tests/` directory currently houses 10 Python test suites covering end-to-end adversarial attacks, data quality invariants, Cloudflare D1 integration, and eligibility logic. In active verification, 129 tests passed in 14.9s.

| File Path | Disk Size | Test Cases | Categorization | Role & Decision Rationale |
| :--- | :---: | :---: | :---: | :--- |
| `tests/adversarial_e2e_test.py` | 27,892 B | 5 | **[MUST RETAIN FOR HANDOVER]** | **Adversarial Security Suite.** Tests SQL injection sanitization, boundary numeric inputs, corrupted/oversized requests, and SQLite WAL concurrency under load. Essential security validation for production. |
| `tests/test_production_remediation_acceptance.py` | 32,432 B | 38 | **[MUST RETAIN FOR HANDOVER]** | **Relational Integrity Acceptance Suite.** Formally verifies Criteria A through J (table populations, certified scheme connections, foreign-key zero orphans, separation of commercial/admin products, and parity between SQLite and D1). Authoritative data invariant suite. |
| `tests/test_scheme_data_quality.py` | 20,165 B | 16 | **[MUST RETAIN FOR HANDOVER]** | **Statutory Data Quality Suite.** Enforces 8 P0 data invariants across master SQLite and D1 replica (zero HTML tags, zero HTML entities, 100% clean JSON decode, zero placeholder strings, URL-safe slugs). Essential whenever scheme data is updated. |
| `tests/test_serverless_d1_e2e.py` | 29,051 B | 22 | **[MUST RETAIN FOR HANDOVER]** | **Serverless D1 Query Engine Suite.** Tests Cloudflare D1 local database integrity, 5,742 discovery schemes, 22 covering indexes, sub-2ms query latency, and Node.js SQLite serverless driver compatibility. |
| `tests/test_verified_only_policy.py` | 8,345 B | 8 | **[MUST RETAIN FOR HANDOVER]** | **Compliance & Safety Policy Suite.** Verifies strict 133 active / 2 archived scheme boundaries, ensuring unverified or obsolete schemes never leak into public search or citizen recommendations. |
| `tests/test_wave2_conversational_intelligence.py` | 10,995 B | 8 | **[MUST RETAIN FOR HANDOVER]** | **Eligibility Engine Unit Tests.** Tests `EligibilityService` directly against `src/lib/schemes.json` across citizen personas (PM-KISAN, PMFBY, Post-Matric Scholarship, Vridhavastha Pension, PM SVANidhi). High-value functional test. |
| `tests/test_citizen_workflow_benchmarks.py` | 32,944 B | 16 | **[MUST RETAIN FOR HANDOVER]** | **Citizen Workflow & Latency Suite.** Tests demographic boundaries (age, income, gender, domicile) across all 135 schemes, alongside edge latency checks. (Network stress tests can be skipped with `-k "not stress"` when offline). |
| `tests/test_hackathon_four_journeys.py` | 10,129 B | 6 | **[ARCHIVE / OPTIONAL]** | **User Journey Verification.** Tests the 4 core reference citizen journeys. Fully functional and passing, but retains "hackathon" naming. Recommendation: Either rename to `test_core_citizen_journeys.py` and retain, or archive as it overlaps with `test_wave2_conversational_intelligence.py`. |
| `tests/test_content_cleansing_audit.py` | 6,749 B | 7 | **[SAFE TO DELETE FOR HANDOVER]** | **Milestone Differential Audit.** Verifies that text cleansing removed boilerplate relative to `data/civix_pre_purification_phase12.db`. In production, the database is already purified. Deleting this test eliminates the dependency on the 65.8 MB backup file. |
| `tests/test_wave1_voice_first_experience.py` | 4,139 B | 5 | **[SAFE TO DELETE FOR HANDOVER]** | **Milestone Component Checker.** Only checks file existence and basic regex contracts of 3 UI files (`WisprFlowComposer.tsx`, etc.). Fragile development milestone check; does not test actual React UI rendering. |

* **Subdirectory `tests/__pycache__/`:** 21 compiled `.pyc` files (912,858 bytes). **[SAFE TO DELETE FOR HANDOVER]** — ephemeral Python compilation artifacts.

---

### 2. `scripts/` Directory Audit (64 Files | 516,824 Bytes)

The `scripts/` directory contains a mix of core operational commands, historical one-off ETL migration pipelines, scratch debug scripts, and un-migrated test suites.

#### A. Core Production / Operational Utilities (6 Files | 89,948 Bytes)
*These scripts are actively wired into repository workflows, build pipelines, and production maintenance.*

| File Path | Disk Size | Categorization | Role & Decision Rationale |
| :--- | :---: | :---: | :--- |
| `scripts/dev.js` | 3,386 B | **[MUST RETAIN FOR HANDOVER]** | **Local Development Orchestrator.** Concurrently starts the Next.js frontend, FastAPI ML backend, and local D1 environment. Invoked by `npm run dev`. |
| `scripts/export_d1_migration.py` | 29,448 B | **[MUST RETAIN FOR HANDOVER]** | **D1 Migration & Seed Generator.** Generates and validates `d1/migrations/0002_seed_data.sql` from the canonical SQLite database. Invoked by `npm run d1:export`. |
| `scripts/sync_schemes_json.py` | 5,064 B | **[MUST RETAIN FOR HANDOVER]** | **Frontend Static Catalog Synchronizer.** Exports approved database records into `src/lib/schemes.json`, which is bundled directly into client search components. |
| `scripts/build_rag_index.py` | 2,563 B | **[MUST RETAIN FOR HANDOVER]** | **RAG Vector/Text Index Builder.** Constructs semantic retrieval indexes from database records for policy Q&A and vector lookup. |
| `scripts/governance_cli.py` | 7,922 B | **[MUST RETAIN FOR HANDOVER]** | **Human Governance CLI Tool.** Administrative tool for scheme lifecycle management, review packet inspection, certification, and verification status enforcement. |
| `scripts/deploy_staging_worker.js` | 41,565 B | **[MUST RETAIN FOR HANDOVER]** | **Cloudflare Staging Worker Deployer.** Bundles and deploys the Cloudflare serverless edge worker with embedded data fixtures. |

---

#### B. Historical ETL Pipelines & Architecture Transition Scripts (15 Files | 219,776 Bytes)
*Pipelines used during initial dataset construction and Phase 12 scheme purification. They can be archived in a `tools/historical_etl/` directory or deleted if the client only needs the final active databases.*

| File Path | Disk Size | Categorization | Role & Decision Rationale |
| :--- | :---: | :---: | :--- |
| `scripts/migrate_csv_to_db.py` | 15,457 B | **[ARCHIVE / OPTIONAL]** | Migrated legacy `schemes_master.csv` into normalized SQLite. Retain in archive if raw CSV re-ingestion is ever required. |
| `scripts/clean_and_normalize_schemes.py` | 34,178 B | **[ARCHIVE / OPTIONAL]** | Full normalization pipeline for raw scheme text and metadata. |
| `scripts/cleanse_boilerplate_descriptions.py` | 39,153 B | **[ARCHIVE / OPTIONAL]** | Phase 12 semantic normalizer that removed boilerplate text. Database already contains purified output. |
| `scripts/purify_catalogue_dedup_attribution.py` | 30,085 B | **[ARCHIVE / OPTIONAL]** | Phase 12 deduplication and source attribution pipeline. |
| `scripts/purify_database.py` | 5,386 B | **[ARCHIVE / OPTIONAL]** | Database purification runner. (Imports `resolve_states.py`). |
| `scripts/remediate_catalogue_and_rules.py` | 19,303 B | **[ARCHIVE / OPTIONAL]** | Production remediation script for eligibility rule syntax. |
| `scripts/migrate_up_schemes.py` | 12,744 B | **[ARCHIVE / OPTIONAL]** | Ingestion pipeline for Uttar Pradesh state schemes. (Imports `up_schemes_spec.py`). |
| `scripts/up_schemes_spec.py` | 13,093 B | **[ARCHIVE / OPTIONAL]** | Data specification dictionary for UP schemes. |
| `scripts/resolve_states.py` | 16,801 B | **[ARCHIVE / OPTIONAL]** | State name resolution and dictionary mapping. |
| `scripts/export_purified_d1.py` | 11,784 B | **[ARCHIVE / OPTIONAL]** | Intermediate Phase 12 D1 exporter (superseded by `export_d1_migration.py`). |
| `scripts/benchmark_d1_performance.py` | 6,597 B | **[ARCHIVE / OPTIONAL]** | Standalone benchmark utility measuring D1 latency across 50 concurrent workers. |
| `scripts/compute_d1_content_hashes.py` | 11,057 B | **[ARCHIVE / OPTIONAL]** | Computes SHA-256 row-content hashes comparing SQLite vs D1 tables. |
| `scripts/audit_live_endpoints.mjs` | 7,470 B | **[ARCHIVE / OPTIONAL]** | Live HTTP probe for Cloudflare staging worker endpoints. |
| `scripts/verify_staging_worker.mjs` | 6,248 B | **[ARCHIVE / OPTIONAL]** | Node test suite for staging worker HTTP contracts. |
| `scripts/remote_d1_up_migration.sql` | 48,067 B | **[ARCHIVE / OPTIONAL]** | Raw SQL migration for UP schemes (already incorporated into `d1/migrations/0002_seed_data.sql`). |

---

#### C. Safe to Delete Scratch, Inspection & Ad-Hoc Scripts (43 Files | 207,100 Bytes)
*One-off inspection scripts, scratch tests, and ad-hoc database patch scripts created during development. None are referenced by application runtimes or build scripts.*

| File Path | Disk Size | Categorization | Role & Decision Rationale |
| :--- | :---: | :---: | :--- |
| `scripts/test_adversarial_d1_purification.py` | 25,175 B | **[SAFE TO DELETE FOR HANDOVER]** | Untracked test suite placed in `scripts/`. Largely duplicates `tests/adversarial_e2e_test.py`. |
| `scripts/test_ts_journeys.mjs` | 5,616 B | **[SAFE TO DELETE FOR HANDOVER]** | Untracked scratch Node script testing TypeScript engine. |
| `scripts/test_attribution.py` | 4,192 B | **[SAFE TO DELETE FOR HANDOVER]** | Untracked scratch test verifying source attribution fields. |
| `scripts/test_eligibility_journeys.mjs` | 3,132 B | **[SAFE TO DELETE FOR HANDOVER]** | Untracked Node script testing 4 journeys in JavaScript. |
| `scripts/test_citizen_d1_client.js` | 1,975 B | **[SAFE TO DELETE FOR HANDOVER]** | Untracked scratch test for local D1 CLI client. |
| `scripts/test_ast_clean.py` | 1,318 B | **[SAFE TO DELETE FOR HANDOVER]** | Untracked scratch script verifying Python AST string cleaning. |
| `scripts/test_json_loads.py` | 175 B | **[SAFE TO DELETE FOR HANDOVER]** | 7-line scratch script testing JSON string quotes. |
| `scripts/verify_source_provenance_and_benefits.py` | 39,786 B | **[SAFE TO DELETE FOR HANDOVER]** | Phase 12.1 one-off verification script. |
| `scripts/verify_remediation.py` | 5,210 B | **[SAFE TO DELETE FOR HANDOVER]** | One-off check for Phase 12 remediation criteria. |
| `scripts/verify_engine_journeys.ts` | 2,736 B | **[SAFE TO DELETE FOR HANDOVER]** | Scratch TS evaluation of 4 citizen profiles. |
| `scripts/verify_cleansing_sql.py` | 1,471 B | **[SAFE TO DELETE FOR HANDOVER]** | Scratch verification of SQL cleansing queries. |
| `scripts/verify_wrangler_local_d1.py` | 1,405 B | **[SAFE TO DELETE FOR HANDOVER]** | Scratch script checking `.wrangler/state/v3/d1` table counts. |
| `scripts/print_acceptance_sql_proof.py` | 6,169 B | **[SAFE TO DELETE FOR HANDOVER]** | Printed SQL proof for acceptance testing during development. |
| `scripts/harden_d1_schema_and_views.py` | 7,304 B | **[SAFE TO DELETE FOR HANDOVER]** | One-off script that applied index hardening (now permanent in migrations). |
| `scripts/split_up_migration.py` | 6,312 B | **[SAFE TO DELETE FOR HANDOVER]** | Helper that chunked SQL files for remote D1 execution limits. |
| `scripts/enforce_verified_only_cleanup.py` | 5,957 B | **[SAFE TO DELETE FOR HANDOVER]** | One-off script enforcing verified-only cleanup. |
| `scripts/create_views_master.py` | 2,765 B | **[SAFE TO DELETE FOR HANDOVER]** | One-off script that created SQLite views. |
| `scripts/export_verified_seed.py` | 2,732 B | **[SAFE TO DELETE FOR HANDOVER]** | Early prototype seed exporter. |
| `scripts/fix_local_canonical.py` | 2,228 B | **[SAFE TO DELETE FOR HANDOVER]** | Ad-hoc script fixing canonical naming typos. |
| `scripts/sync_d1_to_master.py` | 1,218 B | **[SAFE TO DELETE FOR HANDOVER]** | Ad-hoc sync script between databases. |
| `scripts/fix_rule_json.py` | 930 B | **[SAFE TO DELETE FOR HANDOVER]** | Ad-hoc string replacement for rule JSON quotes. |
| `scripts/remote_rule_json_update.sql` | 1,183 B | **[SAFE TO DELETE FOR HANDOVER]** | Ad-hoc SQL update for UP rule quotation. |
| `scripts/inspect_458_sources.py` | 2,676 B | **[SAFE TO DELETE FOR HANDOVER]** | Scratch query inspecting 458 source dossiers. |
| `scripts/analyze_458_sources.py` | 2,495 B | **[SAFE TO DELETE FOR HANDOVER]** | Scratch query analyzing source documents. |
| `scripts/deep_inventory_audit.py` | 2,190 B | **[SAFE TO DELETE FOR HANDOVER]** | One-off inventory checker. |
| `scripts/check_up_rules.py` | 1,548 B | **[SAFE TO DELETE FOR HANDOVER]** | Scratch inspection of UP rule records. |
| `scripts/inspect_up_schemes.py` | 1,281 B | **[SAFE TO DELETE FOR HANDOVER]** | Scratch inspection of UP scheme rows. |
| `scripts/inspect_boilerplate.py` | 1,241 B | **[SAFE TO DELETE FOR HANDOVER]** | Scratch query checking boilerplate phrases. |
| `scripts/debug_rules.py` | 1,124 B | **[SAFE TO DELETE FOR HANDOVER]** | Scratch debug script for rule parsing. |
| `scripts/inspect_exact_up.py` | 1,106 B | **[SAFE TO DELETE FOR HANDOVER]** | Scratch query checking specific UP rows. |
| `scripts/inspect_rules_detailed.py` | 889 B | **[SAFE TO DELETE FOR HANDOVER]** | Scratch script printing rule structures. |
| `scripts/inspect_demographics.py` | 723 B | **[SAFE TO DELETE FOR HANDOVER]** | Scratch query on D1 demographics. |
| `scripts/inspect_specific_up.py` | 713 B | **[SAFE TO DELETE FOR HANDOVER]** | Scratch query inspecting UP scheme records. |
| `scripts/list_all_up_schemes.py` | 677 B | **[SAFE TO DELETE FOR HANDOVER]** | Scratch listing of UP schemes. |
| `scripts/check_kisan.py` | 641 B | **[SAFE TO DELETE FOR HANDOVER]** | Scratch query checking PM-KISAN rows across databases. |
| `scripts/inspect_db_schema.py` | 561 B | **[SAFE TO DELETE FOR HANDOVER]** | Scratch query printing table schema DDL. |
| `scripts/check_rule_json.py` | 518 B | **[SAFE TO DELETE FOR HANDOVER]** | Scratch query validating JSON loads. |
| `scripts/debug_resolve.py` | 408 B | **[SAFE TO DELETE FOR HANDOVER]** | Scratch script testing path resolution. |
| `scripts/audit_d1_purification.py` | 407 B | **[SAFE TO DELETE FOR HANDOVER]** | 15-line scratch script checking row counts. |
| `scripts/check_admin_schemes.py` | 394 B | **[SAFE TO DELETE FOR HANDOVER]** | 15-line scratch query checking admin services. |
| `scripts/inspect_up_more.py` | 367 B | **[SAFE TO DELETE FOR HANDOVER]** | Scratch inspection query. |
| `scripts/inspect_cols.py` | 289 B | **[SAFE TO DELETE FOR HANDOVER]** | Scratch script printing columns. |
| `scripts/check_civix_db.py` | 216 B | **[SAFE TO DELETE FOR HANDOVER]** | 10-line scratch check for database connectivity. |

* **Subdirectory `scripts/__pycache__/`:** 11 compiled `.pyc` files (148,394 bytes). **[SAFE TO DELETE FOR HANDOVER]**.

---

### 3. Testing Configuration Files & Artifacts

| Configuration / Artifact | Disk Size | Categorization | Role & Decision Rationale |
| :--- | :---: | :---: | :--- |
| `.pytest_cache/` (4 files) | 16,306 B | **[SAFE TO DELETE FOR HANDOVER]** | Local pytest cache files (`lastfailed`, `nodeids`, `CACHEDIR.TAG`). Pure temporary test runner cache. |
| `pytest.ini` | *Missing* | **[RECOMMENDED TO CREATE]** | Not present in root. Adding a standardized `pytest.ini` with `testpaths = tests` and `addopts = -v` prevents accidental traversal into `.venv` or `scripts/`. |
| Playwright / Jest configs | *None* | **N/A** | No Jest, Vitest, or Playwright configuration files exist in the repository. |
| Test logs (`*.log`) / Coverage reports | *None* | **N/A** | No residual `.coverage` files, `htmlcov/`, or `test-results/` directories exist on disk. |
| `pyrightconfig.json` | 252 B | **[MUST RETAIN FOR HANDOVER]** | Pyright static analysis configuration for Python services. |
| `eslint.config.mjs` | 975 B | **[MUST RETAIN FOR HANDOVER]** | ESLint configuration for Next.js frontend code. |
| `.github/workflows/ci.yml` | 1,248 B | **[MUST RETAIN FOR HANDOVER]** | GitHub Actions CI workflow running `compileall`, `typecheck`, `lint`, and `build`. |

---

### 4. Databases, Backups & Mock Datasets (315.5 MB Total)

The repository currently contains **9 redundant backup and test databases** consuming over **300 MB** of disk space.

```
Database Files in Repository:
├── Active Production Databases (MUST RETAIN):
│   ├── data/civix.db                           (63,791,104 B |  60.84 MB)  <-- Canonical Master SQLite DB
│   └── d1/civix_d1.db                          (14,389,248 B |  13.72 MB)  <-- Local Cloudflare D1 Edge Replica
│
└── Redundant Backup & Test Databases (SAFE TO DELETE):
    ├── d1/test_d1.db                           (14,340,096 B |  13.68 MB)  <-- Ephemeral export test DB
    ├── d1/civix_d1.db.bak_verified_cleanup     (18,939,904 B |  18.06 MB)  <-- Historical backup
    ├── d1/civix_d1_baseline_phase7.db          ( 8,908,800 B |   8.50 MB)  <-- Phase 7 baseline backup
    ├── d1/civix_d1_pre_purification_phase12.db (18,300,928 B |  17.45 MB)  <-- Phase 12 pre-purification backup
    ├── data/civix.db.bak_verified_cleanup      (67,137,536 B |  64.03 MB)  <-- Historical backup
    ├── data/civix_baseline_phase7.db           (60,952,576 B |  58.13 MB)  <-- Phase 7 baseline backup
    ├── data/civix_pre_clean_backup.db          (60,952,576 B |  58.13 MB)  <-- Pre-clean backup
    ├── data/civix_pre_purification_phase12.db  (65,769,472 B |  62.72 MB)  <-- Phase 12 pre-purification backup
    └── data/master/civix_prod.db               (   200,704 B |   0.19 MB)  <-- Obsolete 377-scheme prototype DB
```

#### Detailed Breakdown of Database Files:

| File Path | Disk Size | Categorization | Role & Decision Rationale |
| :--- | :---: | :---: | :--- |
| `d1/test_d1.db` | 14,340,096 B (13.68 MB) | **[SAFE TO DELETE FOR HANDOVER]** | Ephemeral test database created by `scripts/export_d1_migration.py` to validate SQL seed generation. Automatically recreated on demand during `npm run d1:export`. |
| `d1/civix_d1.db.bak_verified_cleanup` | 18,939,904 B (18.06 MB) | **[SAFE TO DELETE FOR HANDOVER]** | Temporary backup created during verified scheme cleanup. Redundant. |
| `d1/civix_d1_baseline_phase7.db` | 8,908,800 B (8.50 MB) | **[SAFE TO DELETE / ARCHIVE]** | Historical baseline from Phase 7. Obsolete. |
| `d1/civix_d1_pre_purification_phase12.db` | 18,300,928 B (17.45 MB) | **[SAFE TO DELETE / ARCHIVE]** | Snapshot taken prior to Phase 12 purification. Obsolete. |
| `data/civix.db.bak_verified_cleanup` | 67,137,536 B (64.03 MB) | **[SAFE TO DELETE FOR HANDOVER]** | Backup copy created prior to verified-only policy enforcement. Redundant. |
| `data/civix_baseline_phase7.db` | 60,952,576 B (58.13 MB) | **[SAFE TO DELETE / ARCHIVE]** | Historical baseline from Phase 7. Obsolete. |
| `data/civix_pre_clean_backup.db` | 60,952,576 B (58.13 MB) | **[SAFE TO DELETE / ARCHIVE]** | Historical pre-clean backup. Obsolete. |
| `data/civix_pre_purification_phase12.db` | 65,769,472 B (62.72 MB) | **[SAFE TO DELETE / ARCHIVE]** | Phase 12 pre-purification backup. Only referenced by `tests/test_content_cleansing_audit.py`. Once that test is retired, this file should be deleted. |
| `data/master/civix_prod.db` | 200,704 B (0.19 MB) | **[SAFE TO DELETE / ARCHIVE]** | Prototype SQLite database containing only 377 schemes. Superseded by canonical 5,742 scheme database. |

#### Large Data Directories in `data/`:
* `data/audits/` (8 files | 52.28 MB): Detailed audit registries and certification ledgers (`civixai_5742_certification_ledger.json`, `civixai_5742_universal_eligibility_contracts.json`). Note: Some backend forensic discovery tools (`services/core/discovery/`) reference these files. If the client runs discovery pipelines, retain them; if handing over pure web/ML app runtime, they are **[ARCHIVE / OPTIONAL]**.
* `data/snapshots/` (516 files | 130.13 MB): Raw scraped web pages and HTML snapshots. **[ARCHIVE / OPTIONAL]** — completely unneeded for production runtime, already ignored in `.gitignore`.

---

### 5. Recommended Handover Clean-Up Action Plan

Executing this clean-up frees **~302 MB** and presents a clean, professional repo structure to the client:

```powershell
# 1. Remove ephemeral test databases and backups (Frees ~300.9 MB)
Remove-Item -Force d1\test_d1.db, d1\*.bak*, d1\*baseline*, d1\*pre_purification*
Remove-Item -Force data\*.bak*, data\*baseline*, data\*pre_clean*, data\*pre_purification*, data\master\civix_prod.db

# 2. Remove obsolete / milestone test files
Remove-Item -Force tests\test_content_cleansing_audit.py, tests\test_wave1_voice_first_experience.py

# 3. Remove untracked scratch test scripts from scripts/
Remove-Item -Force scripts\test_adversarial_d1_purification.py, scripts\test_ast_clean.py, scripts\test_attribution.py, scripts\test_citizen_d1_client.js, scripts\test_eligibility_journeys.mjs, scripts\test_json_loads.py, scripts\test_ts_journeys.mjs

# 4. Remove one-off inspection and ad-hoc scripts
Remove-Item -Force scripts\inspect_*.py, scripts\check_*.py, scripts\debug_*.py, scripts\analyze_*.py, scripts\deep_inventory_audit.py, scripts\list_all_up_schemes.py, scripts\print_acceptance_sql_proof.py, scripts\audit_d1_purification.py, scripts\verify_cleansing_sql.py, scripts\verify_remediation.py, scripts\verify_source_provenance_and_benefits.py, scripts\verify_wrangler_local_d1.py, scripts\verify_engine_journeys.ts, scripts\fix_*.py, scripts\harden_d1_schema_and_views.py, scripts\split_up_migration.py, scripts\enforce_verified_only_cleanup.py, scripts\create_views_master.py, scripts\export_verified_seed.py, scripts\sync_d1_to_master.py, scripts\remote_rule_json_update.sql

# 5. Clean bytecode and pytest caches
Remove-Item -Recurse -Force .pytest_cache, tests\__pycache__, scripts\__pycache__
```

---

### 6. Handover Quality Verification Checklist

After cleanup, verify that the application and test suite remain 100% operational:

1. **Test Suite Integrity:**
   ```powershell
   .venv\Scripts\pytest tests/ -v
   ```
   *Expected: All 120+ active tests pass without warnings.*
2. **Next.js & Frontend Build:**
   ```powershell
   npm run typecheck
   npm run lint
   npm run build
   ```
   *Expected: Clean compilation and bundle generation.*
3. **D1 Local Migration & Seed Verification:**
   ```powershell
   npm run d1:export
   ```
   *Expected: `scripts/export_d1_migration.py` cleanly generates `d1/migrations/0002_seed_data.sql` and verifies schema.*
4. **Full-Stack Development Server:**
   ```powershell
   npm run dev
   ```
   *Expected: `scripts/dev.js` successfully boots FastAPI (port 8000) and Next.js (port 3000).*
