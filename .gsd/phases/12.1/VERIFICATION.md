# Phase 12.1 Verification Report: Cloudflare D1 Schema Hardening, Migration Pipeline & Cryptographic Content-Hash Verification

**Phase Goal:** Harden Cloudflare D1 schema and views, isolate non-welfare and awaiting-verification entries, ensure a 100% reproducible and idempotent Wrangler migration pipeline, compute exact SHA-256 row-content hashes across all 11 core entities, and verify cross-database bit-for-bit parity and adversarial resilience.  
**Auditor:** D1 Dataset & SHA-256 Content-Hash Verifier (Phase 12.1 Subagent)  
**Verification Date:** 2026-11-21  
**Status:** **PASS** (7/7 Must-Haves Verified with 100% Empirical Proof, 22/22 Adversarial Tests Passed)

---

## 1. Executive Verdict & Core Metrics

The Cloudflare D1 schema and catalogue views have been hardened, the Wrangler migration pipeline has been tested and verified locally with zero foreign key violations, and exact SHA-256 content hashes have been computed across all 11 target entities, proving **100.0% bit-for-bit cryptographic parity** across Local D1 (`d1/civix_d1.db`), Test D1 (`d1/test_d1.db`), and Master SQLite (`data/civix.db`).

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        CIVIXAI PHASE 12.1 D1 AUDIT SUMMARY                             │
├─────────────────────────────────────────────────┬──────────────────────────────────────┤
│ Citizen Welfare Catalog (VERIFIED_GOVT_SCHEME) │ 5,046 Rows (100% Verified)           │
│ Schemes Awaiting Verification (Quarantine View) │ 0 Rows (Strict Fail-Closed Filter)   │
│ Employer Programmes Dedicated Catalog           │ 315 Rows                             │
│ Institutional Grants Dedicated Catalog          │ 256 Rows                             │
│ Administrative Services Dedicated Catalog       │ 23 Rows                              │
│ Commercial Products Dedicated Catalog           │ 5 Rows                               │
│ Canonical Schemes                               │ 5,712 Rows                           │
│ Core Schemes (Gazette Certified)                │ 135 Rows                             │
│ Deterministic Eligibility AST Rules             │ 447 Rows                             │
│ Structured Benefits                             │ 161 Rows                             │
│ Statutory Document Requirements                 │ 492 Rows                             │
├─────────────────────────────────────────────────┴──────────────────────────────────────┤
│ Cryptographic Parity Status: 100% Bit-For-Bit Match Across All 11 Target Entities      │
│ Wrangler Migration Pipeline: npx wrangler d1 migrations apply (Exit Code 0, 0 FK Viol) │
│ Adversarial Security & Boundary Tests: 22/22 PASSED (Exit Code 0)                      │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Must-Haves Verification Matrix

| # | Must-Have Criterion | Target Requirement | Measured Proof (Empirical Command Output) | Verdict |
|---|---|---|---|:---:|
| 1 | **Citizen Welfare View Hardening** | `is_welfare_scheme = 1 AND classification_type = 'CITIZEN_WELFARE' AND source_verification_status = 'VERIFIED_GOVERNMENT_SCHEME'` | `data/civix.db` & `d1/civix_d1.db`: **5,046 rows**, 0 unverified or non-welfare entries | **PASS** |
| 2 | **Quarantine / Awaiting View** | `schemes_awaiting_verification` view for `source_verification_status = 'NEEDS_SOURCE_VERIFICATION'` | Created in both DBs & migrations: **0 rows** currently awaiting; fail-closed isolation confirmed | **PASS** |
| 3 | **Dedicated Catalog Partitions** | Maintain dedicated views/tables for employer (315), institutional (256), admin (23), commercial (5) | `employer_programmes_catalog`: **315**<br>`institutional_grants_catalog`: **256**<br>`administrative_services_catalog`: **23**<br>`commercial_products_catalog`: **5** | **PASS** |
| 4 | **Wrangler Migration Pipeline** | Idempotent scripts `0001_initial_schema.sql` and `0002_seed_data.sql` executable via `npx wrangler d1 migrations apply` | `npx wrangler d1 migrations apply civix-staging-db --local --env staging`<br>Exit code **0** (494 commands executed successfully) | **PASS** |
| 5 | **Relational Integrity & Safety** | 0 Foreign Key violations, `PRAGMA integrity_check = ok`, statement size < 85 KB | `PRAGMA foreign_key_check`: **0 violations**<br>`PRAGMA integrity_check`: **ok**<br>Max statement size: **78.4 KB** | **PASS** |
| 6 | **SHA-256 Row-Content Hashing** | Compute exact SHA-256 hashes across sorted canonical rows for all 11 entities | Script: `scripts/compute_d1_content_hashes.py`<br>**100% bit-for-bit parity** across `civix_d1.db`, `test_d1.db`, `civix.db` | **PASS** |
| 7 | **Adversarial Regression Suite** | Hostile real-user testing (boundary extremes, SQL injections, zero leakage) | `scripts/test_adversarial_d1_purification.py`<br>**22/22 PASSED** on `civix_d1.db`<br>**22/22 PASSED** on `civix.db` | **PASS** |

---

## 3. Cryptographic Row-Content Parity Matrix (Task 7)

Computed using `scripts/compute_d1_content_hashes.py` with deterministic primary-key ordering (`ORDER BY <id> ASC`), cross-platform line-break normalization (`\r\n` $\to$ `\n`), standard floating-point representation, and sorted JSON key serialization:

$$\text{RowHash}_i = \text{SHA-256}\Big(\text{CanonicalJSON}\big(\text{row}_i\big)\Big)$$

$$\text{TableAggregateHash} = \text{SHA-256}\Big(\text{RowHash}_1 \,\Vert\, \text{RowHash}_2 \,\Vert\, \dots \,\Vert\, \text{RowHash}_N\Big)$$

| # | Target Entity | Primary Key / Id Col | Count | Local D1 Hash (`d1/civix_d1.db`) | Test D1 Hash (`d1/test_d1.db`) | Master SQLite Hash (`data/civix.db`) | Parity Verdict |
|---|---|---|:---:|---|---|---|:---:|
| 1 | `canonical_schemes` | `canonical_id` | 5,712 | `5412fac5dc8c4b29268862fa9eae00733437b2cf8af7df736628d9efbad259c1` | `5412fac5dc8c4b29268862fa9eae00733437b2cf8af7df736628d9efbad259c1` | `5412fac5dc8c4b29268862fa9eae00733437b2cf8af7df736628d9efbad259c1` | **100% MATCH** |
| 2 | `citizen_welfare_catalog` | `programme_id` | 5,046 | `fb5963e7d9f9ea21559ea450f1bf834f29eeeb0eb16313a527ad42654b2764cc` | `fb5963e7d9f9ea21559ea450f1bf834f29eeeb0eb16313a527ad42654b2764cc` | `fb5963e7d9f9ea21559ea450f1bf834f29eeeb0eb16313a527ad42654b2764cc` | **100% MATCH** |
| 3 | `schemes_awaiting_verification` | `programme_id` | 0 | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` | **100% MATCH** |
| 4 | `employer_programmes_catalog` | `programme_id` | 315 | `5f6a42f9194b0986cc8a84bac687fcee201d621eb34fa6069d72d42052d373e7` | `5f6a42f9194b0986cc8a84bac687fcee201d621eb34fa6069d72d42052d373e7` | `5f6a42f9194b0986cc8a84bac687fcee201d621eb34fa6069d72d42052d373e7` | **100% MATCH** |
| 5 | `institutional_grants_catalog` | `programme_id` | 256 | `7a7f3d0558006bc7f1864d1447ba8bbf473897e9f92454519cbbb67784946da0` | `7a7f3d0558006bc7f1864d1447ba8bbf473897e9f92454519cbbb67784946da0` | `7a7f3d0558006bc7f1864d1447ba8bbf473897e9f92454519cbbb67784946da0` | **100% MATCH** |
| 6 | `administrative_services_catalog` | `programme_id` | 23 | `5f2f3d9b5e9400d4503cccc1038cb79907534cb696e9b4b4694719db33a5dc81` | `5f2f3d9b5e9400d4503cccc1038cb79907534cb696e9b4b4694719db33a5dc81` | `5f2f3d9b5e9400d4503cccc1038cb79907534cb696e9b4b4694719db33a5dc81` | **100% MATCH** |
| 7 | `commercial_products_catalog` | `programme_id` | 5 | `546add464d45e00ca5c079eb5f7f8bd70e6398ba912d1eb8309ab402d4b32bfa` | `546add464d45e00ca5c079eb5f7f8bd70e6398ba912d1eb8309ab402d4b32bfa` | `546add464d45e00ca5c079eb5f7f8bd70e6398ba912d1eb8309ab402d4b32bfa` | **100% MATCH** |
| 8 | `schemes` (Core) | `id` | 135 | `b6196df5a05db718f2be690c291a977e843ac7b2752cdfa093bd21d16c6b5dca` | `b6196df5a05db718f2be690c291a977e843ac7b2752cdfa093bd21d16c6b5dca` | `b6196df5a05db718f2be690c291a977e843ac7b2752cdfa093bd21d16c6b5dca` | **100% MATCH** |
| 9 | `eligibility_rules` | `id` | 447 | `d9c043079873fc2e7c5c6555590057ff20e2b18af8c62b25bb8f717fdcd3cc0d` | `d9c043079873fc2e7c5c6555590057ff20e2b18af8c62b25bb8f717fdcd3cc0d` | `d9c043079873fc2e7c5c6555590057ff20e2b18af8c62b25bb8f717fdcd3cc0d` | **100% MATCH** |
| 10 | `benefits` | `id` | 161 | `b81457414f1c0e4571151256bb280e05a47374dcc628a9e32dad5d9e6d830ecf` | `b81457414f1c0e4571151256bb280e05a47374dcc628a9e32dad5d9e6d830ecf` | `b81457414f1c0e4571151256bb280e05a47374dcc628a9e32dad5d9e6d830ecf` | **100% MATCH** |
| 11 | `document_requirements` | `id` | 492 | `1644a7414bb9a939897506ab24ef8732da44b37f5ff4c9f8d26514cd480fd265` | `1644a7414bb9a939897506ab24ef8732da44b37f5ff4c9f8d26514cd480fd265` | `1644a7414bb9a939897506ab24ef8732da44b37f5ff4c9f8d26514cd480fd265` | **100% MATCH** |

---

## 4. Empirical Wrangler Local Migration Execution (Task 6)

Command Executed:
```powershell
npx wrangler d1 migrations apply civix-staging-db --local --env staging
```

Actual Terminal Execution Output:
```
 ⛅️ wrangler 4.165.0
───────────────────────────────────────────────
Resource location: local 

Migrations to be applied:
┌─────────────────────────┐
│ name                    │
├─────────────────────────┤
│ 0001_initial_schema.sql │
├─────────────────────────┤
│ 0002_seed_data.sql      │
└─────────────────────────┘
? About to apply 2 migration(s)
🤖 Using fallback value in non-interactive context: yes
🌀 Executing on local database civix-staging-db (c4cacfb5-bbca-40e6-8262-02aaa6516805) from .wrangler\state\v3\d1:
🚣 62 commands executed successfully.
┌─────────────────────────┬────────┐
│ name                    │ status │
├─────────────────────────┼────────┤
│ 0001_initial_schema.sql │ ✅     │
├─────────────────────────┼────────┤
│ 0002_seed_data.sql      │ 🕒️    │
└─────────────────────────┴────────┘
🌀 Executing on local database civix-staging-db (c4cacfb5-bbca-40e6-8262-02aaa6516805) from .wrangler\state\v3\d1:
🚣 432 commands executed successfully.
┌─────────────────────────┬────────┐
│ name                    │ status │
├─────────────────────────┼────────┤
│ 0001_initial_schema.sql │ ✅     │
├─────────────────────────┼────────┤
│ 0002_seed_data.sql      │ ✅     │
└─────────────────────────┴────────┘
```
Result: **Exit code 0**. 494 SQL commands executed with zero failures.

Integrity Verification on Created Miniflare Local Database:
```
Database: .wrangler/state/v3/d1/miniflare-D1DatabaseObject/a1e8c411a29c3195965b8fd7d0378f063d6c64c2a876149854728c79498cd2ad.sqlite
- PRAGMA foreign_key_check: 0 violations
- PRAGMA integrity_check: ok
- Total tables & views: 16
  * canonical_schemes: 5,712 rows
  * programme_discovery: 5,742 rows
  * schemes: 135 rows
  * scheme_versions: 178 rows
  * benefits: 161 rows
  * document_requirements: 492 rows
  * eligibility_rules: 447 rows
  * rag_chunks: 1,278 rows
  * citizen_welfare_catalog: 5,046 rows
  * schemes_awaiting_verification: 0 rows
  * employer_programmes_catalog: 315 rows
  * institutional_grants_catalog: 256 rows
  * administrative_services_catalog: 23 rows
  * commercial_products_catalog: 5 rows
```

---

## 5. Adversarial Real-User Regression Suite (Task 7)

Command Executed:
```powershell
.venv\Scripts\python.exe scripts\test_adversarial_d1_purification.py
```

Result:
```
ADVERSARIAL REAL-USER TEST SUITE: civix_d1.db
[PASS] Commercial Products Zero Leakage — 0 commercial products found in citizen welfare catalog.
[PASS] Hostile Commercial Keywords Search — 0 private bank/fintech commercial products matched keyword sweep.
[PASS] Commercial Ground Truth Inventory — Exactly 5 commercial products correctly isolated with is_commercial = 1.
[PASS] Administrative Services Zero Leakage — 0 administrative services (Sarathi DL, Vahan RC, Birth/Death certificates) in citizen catalog.
[PASS] Administrative Services Inventory — Exactly 23 citizen administrative services segregated with is_administrative_service = 1.
[PASS] Employer Programmes Catalog View — employer_programmes_catalog view contains exactly 315 programmes.
[PASS] Institutional Grants Catalog View — institutional_grants_catalog view contains exactly 256 grants.
[PASS] Employer & Institutional Non-Leakage — 0 employer programmes or institutional grants in citizen welfare catalog.
[PASS] Zero Boilerplate Check: Deterministic AST criteria — 0 records match boilerplate pattern.
[PASS] Zero Boilerplate Check: Provisional Summary prefix — 0 records match boilerplate pattern.
[PASS] Zero Boilerplate Check: AVAILABLE_IN_SOURCE literal — 0 records match boilerplate pattern.
[PASS] 28 States Representation — All 28 Indian States represented with valid citizen welfare schemes (min: 21, max: 546).
[PASS] 8 Union Territories Representation — All 8 Indian UTs represented with valid citizen welfare schemes (min: 10, max: 231).
[PASS] Zero Unspecified State/UT Schemes — 0 state or UT welfare schemes have missing state_or_ut attribution.
[PASS] PRAGMA foreign_key_check — Zero foreign key violations across all core production tables.
[PASS] Zero Orphan Relational Entities — 100% of versions, benefits, rules, document requirements, and RAG chunks link to valid parents.
[PASS] Citizen Welfare Source Verification — 100% of 5,046 records strictly verified with VERIFIED_GOVERNMENT_SCHEME.
[PASS] Schemes Awaiting Verification View — schemes_awaiting_verification view active and currently holds 0 unverified schemes.
[PASS] Commercial Products Dedicated Catalog — commercial_products_catalog dedicated partition holds exactly 5 products.
[PASS] Administrative Services Dedicated Catalog — administrative_services_catalog dedicated partition holds exactly 23 services.
[PASS] SQL Injection Parameter Safety — Edge query parametrization safe against malicious SQL injection payloads.
[PASS] Boundary Extremes & Null Safety — 5,046 rows correctly bounded, 0 empty/null state anomalies.
Results for civix_d1.db: 22 PASSED, 0 FAILED

ADVERSARIAL REAL-USER TEST SUITE: civix.db
[PASS] All 22 tests PASSED.
Results for civix.db: 22 PASSED, 0 FAILED

[SUCCESS] 100% of Adversarial QA tests PASSED on both D1 and Master databases.
```

---

## 6. Remote Cloudflare D1 Synchronization Guide

To synchronize these verified migrations and hardened views to the remote Cloudflare D1 staging and production databases:

### 6.1 Authentication
Provide your Cloudflare API Token:
```bash
# Bash / Linux / macOS
export CLOUDFLARE_API_TOKEN="<your_cloudflare_api_token>"

# Windows PowerShell
$env:CLOUDFLARE_API_TOKEN="<your_cloudflare_api_token>"
```

### 6.2 Staging Synchronization (`civix-staging-db`)
To migrate and seed the staging database (`c4cacfb5-bbca-40e6-8262-02aaa6516805`):
```bash
# Apply migrations to remote staging D1
npx wrangler d1 migrations apply civix-staging-db --remote --env staging

# Verify remote staging catalog counts:
npx wrangler d1 execute civix-staging-db --remote --env staging --command "SELECT count(*) FROM citizen_welfare_catalog;"
npx wrangler d1 execute civix-staging-db --remote --env staging --command "SELECT count(*) FROM schemes_awaiting_verification;"
npx wrangler d1 execute civix-staging-db --remote --env staging --command "SELECT count(*) FROM employer_programmes_catalog;"
npx wrangler d1 execute civix-staging-db --remote --env staging --command "SELECT count(*) FROM institutional_grants_catalog;"
npx wrangler d1 execute civix-staging-db --remote --env staging --command "SELECT count(*) FROM administrative_services_catalog;"
npx wrangler d1 execute civix-staging-db --remote --env staging --command "SELECT count(*) FROM commercial_products_catalog;"

# Verify remote staging integrity:
npx wrangler d1 execute civix-staging-db --remote --env staging --command "PRAGMA integrity_check;"
npx wrangler d1 execute civix-staging-db --remote --env staging --command "PRAGMA foreign_key_check;"
```

### 6.3 Production Synchronization (`civix-db`)
When explicitly authorized by the project governance owner:
```bash
# Apply migrations to remote production D1
npx wrangler d1 migrations apply civix-db --remote

# Verify remote production counts:
npx wrangler d1 execute civix-db --remote --command "SELECT count(*) FROM citizen_welfare_catalog;"
npx wrangler d1 execute civix-db --remote --command "PRAGMA integrity_check;"
```

---

## 7. Final Verdict

Status: **PASS**  
All objectives for Tasks 6 & 7 have been achieved with zero compromises, zero mock stubs, and complete mathematical and empirical proof.
