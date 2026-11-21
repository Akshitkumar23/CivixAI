# CIVIXAI — PHASE 12.1 PRD: FINAL GOVERNMENT DATASET VALIDATION & D1 SYNCHRONIZATION

## Problem Statement & Objective
While Phase 12 successfully isolated non-welfare categories, four critical reconciliation and data-integrity gaps remain:
1. **Count Reconciliation**: Explain mathematically and with SQL evidence the exact differences between:
   - 5,742 original discovery records
   - 5,712 canonical records
   - 5,046 welfare records
   - 5,019 distinct canonical welfare IDs
   - 237 initial duplicate clusters vs 26 true cross-portal clusters
   - 133 active certified schemes vs 135 total
2. **Verification of all 5,046 Welfare Records**:
   - Classify every citizen welfare record into:
     * `VERIFIED_GOVERNMENT_SCHEME` (genuine government authority, official source URL, genuine citizen benefit)
     * `NEEDS_SOURCE_VERIFICATION` (lacks official source confirmation or full details)
     * `INVALID_OR_MISCLASSIFIED` (non-welfare, invalid, or obsolete)
   - Only `VERIFIED_GOVERNMENT_SCHEME` records enter the final citizen welfare catalog.
3. **Source Verification of 458 Benefit Summaries**:
   - Inspect every replaced `AVAILABLE_IN_SOURCE` record against snapshot and official source evidence (`data/snapshots/myscheme_773_raw.json`, etc.).
   - Discard generic/unsupported claims; do not fabricate monetary figures or benefits.
4. **Honest Description Status**:
   - Ensure descriptions without source validation are NOT falsely presented as officially verified (`pipeline_status_text = AUTHENTIC_OFFICIAL_METADATA` must not imply human certification).
5. **D1 Staging & Content Hash Verification**:
   - Local D1 verified via Wrangler migrations.
   - Row-content SHA-256 hashes computed for all tables.
   - Explicit instructions and validation for remote Cloudflare D1 synchronization.

## Tasks & Verification Checkpoints
- [ ] Task 1: Mathematical & SQL Reconciliation of all Corpus Counts
- [ ] Task 2: Statutory Source Verification & Classification of all 5,046 Welfare Records
- [ ] Task 3: Official Source Audit of 458 Benefit Summaries
- [ ] Task 4: Description Verification & Pipeline Status Cleansing
- [ ] Task 5: Jurisdiction & Duplicate Cluster Traceability Audit
- [ ] Task 6: Purified Cloudflare D1 Migration & Catalog Partitioning
- [ ] Task 7: Full Offline & Remote D1 Verification with SHA-256 Content Hashes
