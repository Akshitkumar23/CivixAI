# Phase 10 Research Report: Independent Validation of Prior Antigravity Claims & Critical Final Question

## 1. Executive Summary

- **Phase**: Phase 10 (Independent Forensic Verification of Prior Antigravity Claims & Critical Invariant Sizing)
- **Target Databases**: `data/civix.db` (Master) and `d1/civix_d1.db` (D1 Replica)
- **Test Runner**: Pytest 9.0.3 on Python 3.14.5
- **Audit Date**: 2026-11-20
- **Auditor**: Worker 4 (`gsd-researcher`) — D1 Parity, Source URL & Prior Claim Verification Auditor
- **Status**: COMPLETE

---

## 2. Independent Evaluation of Prior Antigravity Claims

Each prior claim made across previous development sessions was subjected to independent, strictly read-only empirical verification:

```
┌────────────────────────────────────────────────────────────────────────┐
│ INDEPENDENT VERIFICATION MATRIX OF PRIOR CLAIMS                       │
├───────────────────────────────────┬────────────────────┬───────────────┤
│ Prior Claim                       │ Empirical Findings │ Final Verdict │
├───────────────────────────────────┼────────────────────┼───────────────┤
│ 1. Zero HTML entities             │ 0 violations found │ VERIFIED      │
│ 2. Zero HTML tags                 │ 0 violations found │ VERIFIED      │
│ 3. Zero malformed JSON            │ 0 errors in 71,664 │ VERIFIED      │
│ 4. Zero dummy records             │ 0 dummy, 4 retail  │ PARTIAL       │
│ 5. Zero orphaned records          │ 0 FK violations    │ VERIFIED      │
│ 6. 100% mandatory compliance      │ 100% statutory P0  │ PARTIAL       │
│ 7. 5,742 valid schemes            │ 5,738 govt schemes │ PARTIAL       │
│ 8. 21/21 passing tests            │ 44/44 passing      │ VERIFIED+     │
└───────────────────────────────────┴────────────────────┴───────────────┘
```

---

## 3. Deep Empirical Evidence Per Claim

### Claim 1: Zero HTML Entities — VERIFIED
- **Audit Scope**: Full scan across all text/varchar columns in `programme_discovery`, `schemes`, `scheme_versions`, `benefits`, `eligibility_rules`, `document_requirements`.
- **Target Entities**: `&amp;`, `&quot;`, `&nbsp;`, `&#39;`, `&lt;`, `&gt;`, `&rsquo;`, `&#x27;`, and all numeric/hex entities `&#...;`.
- **Result**: **0 entity remnants detected**. The text cleaning pipeline has successfully sanitized all entities into standard Unicode text.

### Claim 2: Zero HTML Tags — VERIFIED
- **Audit Scope**: Full regex scan for opening/closing HTML tags (`<p>`, `<div>`, `<span>`, `<br>`, `<li>`, `<a>`, `<table>`, etc.) across all text columns.
- **Result**: **0 raw HTML tags detected**. All HTML formatting has been stripped or converted to plain text.

### Claim 3: Zero Malformed JSON — VERIFIED
- **Audit Scope**: Strict `json.loads()` evaluation of every populated JSON column in the database:
  - `programme_discovery.aliases`: 5,742 records (0 errors)
  - `programme_discovery.source_records`: 5,742 records (0 errors)
  - `programme_discovery.lineage`: 5,742 records (0 errors)
  - `rag_chunks.metadata_json`: 1,278 records (0 errors)
  - `recommendation_items.reasons_json`: 26,091 records (0 errors)
  - `recommendation_items.missing_facts_json`: 26,091 records (0 errors)
  - `scheme_certification_dossiers` JSON columns (6 columns * 163 records): 978 records (0 errors)
- **Total Payloads Tested**: **71,664 JSON strings**.
- **Result**: **Zero (0) malformed JSON payloads**. Every single JSON payload parses cleanly.
- *(Note on `applicability`: The column `applicability` in `programme_discovery` is an ENUM VARCHAR `'CITIZEN' | 'NON_CITIZEN'`, not a JSON string).*

### Claim 4: Zero Dummy Records — PARTIALLY VERIFIED
- **Audit Scope**: Inspection for strings like `"test"`, `"dummy"`, `"sample"`, `"lorem ipsum"`, `"mock"`, `"placeholder"` in primary keys, titles, and descriptions.
- **Result**:
  - Mock/test schemes: **0 found** (zero "test scheme" or "dummy" records).
  - Commercial retail banking products: **4 records found** in `programme_discovery`:
    1. `bajaj_sbi_personal_loan`: "Top NBFC/Bank Instant Loans (Bajaj Finserv & SBI)" (`https://www.onlinesbi.sbi/`)
    2. `hdfc_credila_education_loan`: "HDFC Credila Higher Education Loans" (`https://www.hdfccredila.com/`)
    3. `hdfc_icici_term_life`: "Premium Term Life Insurance (HDFC Life / ICICI Pru)" (`https://www.policybazaar.com/`)
    4. `star_niva_health_insurance`: "Top Private Health Insurance (Star Health / Niva Bupa)" (`https://www.policybazaar.com/`)
- **Verdict**: PARTIALLY VERIFIED. While zero synthetic test dummies exist, 4 private retail banking/insurance products are present in the catalogue.

### Claim 5: Zero Orphaned Records — VERIFIED
- **Audit Scope**: Foreign key integrity sweep across all parent-child relational pairs:
  - `benefits.scheme_version_id -> scheme_versions.id`: **0 orphans** (161/161 valid)
  - `eligibility_rules.scheme_version_id -> scheme_versions.id`: **0 orphans** (447/447 valid)
  - `document_requirements.scheme_version_id -> scheme_versions.id`: **0 orphans** (492/492 valid)
  - `scheme_versions.scheme_id -> schemes.id`: **0 orphans** (178/178 valid)
  - `schemes.authority_id -> authorities.id`: **0 orphans** (135/135 valid)
  - `schemes.category_id -> categories.id`: **0 orphans** (135/135 valid)
- **Result**: **Zero (0) foreign key orphans**. Relational integrity is 100% sound.

### Claim 6: 100% Mandatory Field Compliance — PARTIALLY VERIFIED
- **Audit Scope**: Checking NOT NULL and non-empty string compliance across all schema columns.
- **Result**:
  - Statutory mandatory fields defined in `tests/test_scheme_data_quality.py` (`programme_id`, `canonical_name`, `category`, `jurisdiction`, `official_url`): **100% compliant (0 NULLs / 0 empty across all 5,742 records)**.
  - In `schemes`: Mandatory fields (`id`, `canonical_name`, `status`, `is_active`, `lifecycle_status`): **100% compliant (0 NULLs)**.
  - Central `ministry` field: **5,072 records in `programme_discovery` have `ministry = NULL`**.
- **Explanation**: The 5,072 schemes with NULL `ministry` are State/UT-administered schemes. They have a state jurisdiction and an authority/department, but no central Union Ministry. While legally and architecturally correct, claiming 100% field population is invalid if `ministry` is considered mandatory.

### Claim 7: 5,742 Valid Schemes — PARTIALLY VERIFIED
- **Total Records in `programme_discovery`**: **5,742**.
- **Distinct Primary Keys (`programme_id`)**: **5,742 (100% unique)**.
- **Distinct Canonical Names (case-insensitive)**: **5,741**.
  - Duplicate: `'national pension system (nps)'` appears twice (one as central sector, one as state sector).
- **Commercial Products**: **4**.
- **Authentic Statutory Government Schemes**: **5,738 schemes (99.93%)**.

### Claim 8: 21/21 Passing Tests — VERIFIED & EXPANDED
- **Command Executed**: `.venv\Scripts\python.exe -m pytest` in strictly read-only mode.
- **Exit Code**: `0` (Success).
- **Execution Time**: 15.90 seconds.
- **Test Breakdown**:
  - `tests/adversarial_e2e_test.py`: 5 passed
  - `tests/test_scheme_data_quality.py`: 16 passed
  - `tests/test_serverless_d1_e2e.py`: 23 passed
- **Total**: **44 / 44 PASSED (100% pass rate)**.
- **Verdict**: The prior 21 tests pass completely (5 + 16 = 21), and the suite has been expanded with 23 serverless D1 tests to a total of 44 passing tests.

---

## 4. Critical Final Question: Exact Forensic Numbers

```
========================================================================================
CIVIXAI FORENSIC CENSUS (EXACT NUMBERS)
========================================================================================
1. GENUINELY DISTINCT INDIAN GOVERNMENT SCHEMES STORED:
   - Total rows in programme_discovery: 5,742
   - Unique statutory primary keys (programme_id): 5,742
   - Distinct canonical names: 5,741 (1 duplicate: National Pension System)
   - Retail commercial banking/loan products: 4
   - GENUINE STATUTORY GOVERNMENT WELFARE SCHEMES: 5,738
   - Core Certified Schemes (schemes table): 135 (133 match discovery IDs)

2. VERIFIED OFFICIAL SOURCES:
   - Populated URLs: 5,742 / 5,742 (100.00%)
   - Official Government Domains (.gov.in / .nic.in): 5,724 (99.69%)
     * Portal Aggregated (myscheme.gov.in): 5,125 (89.25%)
     * Direct Ministry / State Government Portals: 599 (10.43%)
   - Institutional / Educational (.ac.in / .org.in): 1 (0.02%)
   - Non-government / Commercial / Quasi-gov (.in / .com): 17 (0.30%)
   - Missing / Broken URLs: 0 (0.00%)
   - Certified schemes with verified source/application URLs: 134 / 135 (99.26%)

3. SCHEMES WITH SUFFICIENTLY COMPLETE ELIGIBILITY & BENEFIT INFORMATION:
   A. In National Discovery Catalogue (programme_discovery):
      - Flagged eligibility_available = 1: 3,990 schemes (69.49%)
      - Operational Readiness Status (eligibility_status):
        * ELIGIBILITY_READY: 27 schemes (0.47%)
        * ELIGIBILITY_REVIEW (Free-text criteria present, pending AST): 4,038 schemes (70.32%)
        * INSUFFICIENT_OFFICIAL_EVIDENCE: 983 schemes (17.12%)
        * Non-citizen / Institutional / Employer-only: 640 schemes (11.15%)
        * Departmental / Service / Unresolved: 54 schemes (0.94%)
      - Governance Status:
        * CERTIFIED: 27 schemes (0.47%)
        * HUMAN_REVIEW_REQUIRED: 3,963 schemes (69.02%)
        * DISCOVERY_CATALOGUE: 1,097 schemes (19.11%)
        * Others: 655 schemes (11.40%)
   B. In Certified Core Schemes (schemes table):
      - Total certified schemes: 135 schemes
      - Schemes with structured AST eligibility rules: 135 (100%)
      - Schemes with structured benefit amounts & tranches: 135 (100%)
      - Schemes with structured document requirements: 135 (100%)
      - High-fidelity citizen recommendation support: 135 schemes in civix.db
        (NOTE: Currently 0 schemes in d1/civix_d1.db until seed migration is extended).
========================================================================================
```
