# CIVIXAI — PHASE 12 PRD: GOVERNMENT SCHEME DATABASE PURIFICATION

## Problem Statement
The current database contains 5,742 raw discovery records and 5,251 canonical records, which include:
- 5 private commercial products (Bajaj, HDFC Credila, Zerodha/Groww, etc.)
- 23 administrative citizen services (Driving licence, certificates, registrations)
- 315 employer-only programs and 256 institutional grants mixed with citizen welfare
- 237 duplicate clusters with 728 source records
- 3,860 records with fake pipeline boilerplate descriptions ("Deterministic official eligibility criteria, AST...")
- 295 state welfare schemes with missing state_or_ut attribution

## Target Outcome
A purified, authentic Cloudflare D1 database containing:
1. Citizen welfare catalogue with ONLY genuine government welfare schemes from Central (GoI), 28 States, and 8 UTs.
2. Complete exclusion of commercial products, administrative citizen services, and scraper artifacts from the citizen catalogue.
3. Separation of employer programmes and institutional grants.
4. Resolution and deduplication of all 237 duplicate clusters without losing distinct state implementations.
5. Accurate State and UT attribution for all schemes.
6. Authentic, clean human descriptions replacing all pipeline boilerplate text.
7. 100% reproducible Cloudflare D1 SQL import migration.
8. Exact SQL proof for all final counts.

## Tasks & Verification Checkpoints
- [x] Task 1: Checksum & Pre-Purification Backup Creation
- [x] Task 2: Forensic Audit & Deduplication of 237 Duplicate Clusters
- [x] Task 3: Exclude Commercial Products, Administrative Services & Scraper Artifacts
- [x] Task 4: Attribute Unspecified States/UTs across all 28 States and 8 UTs
- [x] Task 5: Cleanse Pipeline Boilerplate Descriptions & Elevate Scheme Quality
- [x] Task 6: Cloudflare D1 Schema & Data Migration (Reproducible SQL)
- [x] Task 7: Final Acceptance Criteria SQL Verification & Evidence Generation
