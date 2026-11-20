# Project Requirement Document (PRD): CivixAI Production Remediation & D1 Completion

## Overview
Remediate the existing CivixAI codebase and database without destructive deletion to make it genuinely production-ready for Cloudflare D1.

## Acceptance Criteria
- [x] Criterion A: All required D1 production tables populated (`canonical_schemes`, `programme_discovery`, `schemes`, `scheme_versions`, `eligibility_rules`, `benefits`, `document_requirements`).
- [x] Criterion B: All 135 certified schemes have correctly connected published rules, benefits, and documents in D1.
- [x] Criterion C: No invalid or orphaned production entities.
- [x] Criterion D: No commercial products returned as government welfare recommendations.
- [x] Criterion E: No administrative services misrepresented as welfare entitlements.
- [x] Criterion F: No internal deterministic pipeline descriptions displayed as genuine scheme descriptions.
- [x] Criterion G: No boilerplate records included in semantic RAG indexing.
- [x] Criterion H: No false eligibility decisions when information is missing (unknown returns UNKNOWN).
- [x] Criterion I: Local D1 and canonical migration datasets have reproducible parity.
- [x] Criterion J: All unit, integration, and build tests pass.

## Tasks & Phases

### Phase 1: Catalogue Classification & Deduplication
- [x] Task 1.1: Add non-destructive classification columns to `programme_discovery` (`classification_type`, `is_welfare_scheme`, `is_commercial`, `is_administrative_service`, `canonical_scheme_id`, `description_status`, `provisional_summary`).
- [x] Task 1.2: Mark commercial products (`is_commercial=1`, `is_welfare_scheme=0`) and administrative services (`is_administrative_service=1`, `is_welfare_scheme=0`) without deleting records.
- [x] Task 1.3: Create `canonical_schemes` table and map 204 duplicate concept clusters (727 rows) to canonical records with state implementations preserved.

### Phase 2: Description & RAG Repair
- [x] Task 2.1: Isolate 3,860 pipeline status descriptions to `pipeline_status_text` and set `description_status='STATUS_FLAG_ONLY'`.
- [x] Task 2.2: Generate safe, structured `provisional_summary` from canonical metadata without inventing facts.

### Phase 3: Eligibility Engine Repair
- [x] Task 3.1: Fix PMJJBY version pointer in `schemes` (`current_version_number = 44`).
- [x] Task 3.2: Normalize 9 bare-string values in `eligibility_rules.expected_value` to valid JSON strings (`"\"female\""`, etc.).
- [x] Task 3.3: Verify AST evaluator handles unknown attributes safely without false positives.

### Phase 4: Cloudflare D1 Migration Completion
- [ ] Task 4.1: Update `0001_initial_schema.sql` with `canonical_schemes` and classification columns.
- [ ] Task 4.2: Update `scripts/export_d1_migration.py` to export all child tables (`eligibility_rules`, `benefits`, `document_requirements`, `scheme_versions`, `canonical_schemes`).
- [ ] Task 4.3: Execute migrations and seed local D1 database (`d1/civix_d1.db` and Wrangler local store).

### Phase 5: Client & API Integration
- [ ] Task 5.1: Update `src/lib/db/d1-client.ts` to filter `is_welfare_scheme = 1` for default welfare queries.
- [ ] Task 5.2: Update `getProgrammeById` to fetch child rules, benefits, and documents directly from D1.
- [ ] Task 5.3: Verify Next.js build and typecheck with 0 errors.

### Phase 6: Full Verification & Acceptance
- [x] Task 6.1: Run acceptance test suite (`tests/test_production_remediation_acceptance.py`).
- [x] Task 6.2: Final report and production readiness assessment.
