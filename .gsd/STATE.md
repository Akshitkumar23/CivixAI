# CivixAI State

## Current Phase
Phase 10: Production Remediation & Cloudflare D1 Completion (Implementation Mode)

## Active Wave
Wave 1: Non-Destructive Classification, Description & Eligibility Remediation
- Worker 1: Catalog & Rule Remediation Engineer (`gsd-executor`)
  - Target: `scripts/remediate_catalogue_and_rules.py`, `data/civix.db`
  - Action: Add classification columns, exclude commercial products & administrative services from welfare flags without deleting, map 204 duplicate clusters to `canonical_schemes`, isolate 3,860 boilerplate descriptions, fix PMJJBY v44 pointer, normalize 9 bare strings in `eligibility_rules`.
- Worker 2: Cloudflare D1 Migration & Complete Seed Exporter (`gsd-executor`)
  - Target: `scripts/export_d1_migration.py`, `d1/migrations/0001_initial_schema.sql`, `d1/migrations/0002_seed_data.sql`
  - Action: Update D1 DDL to include `canonical_schemes` and classification columns; update exporter to seed all child tables (`eligibility_rules`, `benefits`, `document_requirements`, `scheme_versions`); respect D1 100KB statement limit.
- Worker 3: Production Remediation QA & Acceptance Verifier (`gsd-verifier`)
  - Target: `tests/test_production_remediation_acceptance.py`
  - Action: Build and run comprehensive acceptance tests asserting criteria A through J.

## Baseline Checksums (Recorded)
- `data/civix_baseline_phase7.db`: `b3f3c6ff767588a0c365193671e85a0aa2f28998d23378c117e90a5d195501f0`
- `d1/civix_d1_baseline_phase7.db`: `efd87cfbed40bf648b9037f219cb2c33bcb8c38da49f332abb15e21b3c6c9604`
