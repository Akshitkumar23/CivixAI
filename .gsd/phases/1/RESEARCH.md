# Phase 1: Physical Database Discovery & Forensic Audit

**Auditor:** Worker 1 — Physical Database & Exact Count Auditor (`gsd-researcher`)  
**Audit Timestamp:** 2026-11-20T14:40:00Z  
**Mode:** Strictly Read-Only Forensic Audit  
**Target Environment:** Local Master (`data/civix.db`), Replica (`d1/civix_d1.db`), and Supporting Stores  

---

## 1. Physical Database Inventory & Cryptographic Hashes

Every database file in the project was audited via Python 3 (SQLite engine `3.50.4`) using strict read-only URI connections (`file:<path>?mode=ro`). Cryptographic SHA-256 hashes and physical sizes were computed directly from disk byte streams.

| Physical File Path | File Size (Bytes) | Size (MB) | Last Modified (UTC) | SHA-256 Cryptographic Hash | SQLite Engine / PRAGMA `user_version` | Status / Role |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `data/civix.db` | 60,952,576 | 58.1289 MB | 2026-11-20 14:25:24 | `b3f3c6ff767588a0c365193671e85a0aa2f28998d23378c117e90a5d195501f0` | SQLite 3.50.4 / `user_version=0` | Primary Master SQLite Database |
| `data/civix_pre_clean_backup.db` | 60,952,576 | 58.1289 MB | 2026-11-20 14:04:09 | `d879084ee8d676748c4fea422d0ed190c0fbf663480f1f97af4c414ffd7143a7` | SQLite 3.50.4 / `user_version=0` | Pristine Pre-Clean Snapshot Backup |
| `d1/civix_d1.db` | 8,908,800 | 8.4961 MB | 2026-11-20 14:26:41 | `efd87cfbed40bf648b9037f219cb2c33bcb8c38da49f332abb15e21b3c6c9604` | SQLite 3.50.4 / `user_version=0` | Local Edge Replica (Cloudflare D1) |
| `d1/test_d1.db` | 8,908,800 | 8.4961 MB | 2026-11-20 14:26:32 | `efd87cfbed40bf648b9037f219cb2c33bcb8c38da49f332abb15e21b3c6c9604` | SQLite 3.50.4 / `user_version=0` | Exact Bitwise Twin of `d1/civix_d1.db` |
| `data/master/civix_prod.db` | 200,704 | 0.1914 MB | 2026-04-18 01:33:06 | `2d70938cce999916f8b76540d3adac3bbceddcc98fda85a151317757540a5c12` | SQLite 3.50.4 / `user_version=0` | Legacy Prototype DB (377 schemes) |
| `data/snapshots/myscheme_details.db` | 48,435,200 | 46.1914 MB | 2026-10-02 11:34:43 | `68fa0c12de94ed5620babbf75c4c7a7e955ea27faaf69af2c5c1b84bd3f33767` | SQLite 3.50.4 / `user_version=0` | Upstream Raw Snapshot Store (4,208 rows) |
| `.wrangler/.../2be4a4de...sqlite` | 9,003,008 | 8.5859 MB | 2026-11-20 14:28:40 | `10ca5c20d35459c611b0c4cb0bd69d9ceb177a3e3d54e71a0219d9a9e98eeced` | SQLite 3.50.4 / `user_version=0` | Miniflare Emulated D1 Database |
| `data/civix_baseline_pristine.db` | N/A | N/A | N/A | **DOES NOT EXIST ON DISK** | N/A | Reference baseline is JSON: `data/audits/civixai_27_reference_eligibility_baseline.json` |

---

## 2. Low-Level SQLite PRAGMA Metrics

```sql
-- Forensic PRAGMA parameters across physical databases
PRAGMA page_size;
PRAGMA page_count;
PRAGMA freelist_count;
PRAGMA encoding;
PRAGMA journal_mode;
PRAGMA schema_version;
PRAGMA user_version;
```

| Parameter | `data/civix.db` | `d1/civix_d1.db` | `data/civix_pre_clean_backup.db` | `data/master/civix_prod.db` | `data/snapshots/myscheme_details.db` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Page Size** | 4,096 bytes | 4,096 bytes | 4,096 bytes | 4,096 bytes | 4,096 bytes |
| **Page Count** | 14,881 pages | 2,175 pages | 14,881 pages | 49 pages | 11,825 pages |
| **Freelist Count** | 6 pages | 0 pages | 0 pages | 0 pages | 0 pages |
| **Text Encoding** | `UTF-8` | `UTF-8` | `UTF-8` | `UTF-8` | `UTF-8` |
| **Journal Mode** | `wal` | `delete` | `wal` | `delete` | `wal` |
| **Schema Version**| 188 | 45 | 188 | 1 | 1 |
| **User Version** | 0 | 0 | 0 | 0 | 0 |
| **Application ID**| 0 | 0 | 0 | 0 | 0 |

---

## 3. Comprehensive Database Catalog for `data/civix.db`

`data/civix.db` contains **36 tables** (including 5 SQLite FTS5 shadow tables), **0 views**, **0 user triggers**, and **1 FTS5 virtual table** (`rag_chunks_fts`).

### Table Inventory & Physical Row Counts

| Table Name | Physical Row Count | Columns | Foreign Keys | Table Indexes | Primary Key Column |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `audit_logs` | 860 | 9 | 0 | 3 | `id` (VARCHAR 128) |
| `authorities` | 40 | 6 | 0 | 1 | `id` (VARCHAR 64) |
| `benefit_drafts` | 47 | 11 | 1 (`changeset_id` -> `scheme_changesets.id`) | 1 | `id` (VARCHAR 128) |
| `benefits` | 161 | 20 | 1 (`scheme_version_id` -> `scheme_versions.id`) | 1 | `id` (VARCHAR 128) |
| `categories` | 12 | 4 | 0 | 2 | `id` (VARCHAR 64) |
| `document_drafts` | 94 | 6 | 1 (`changeset_id` -> `scheme_changesets.id`) | 1 | `id` (VARCHAR 128) |
| `document_requirements` | 492 | 10 | 1 (`scheme_version_id` -> `scheme_versions.id`) | 1 | `id` (VARCHAR 128) |
| `duplicate_candidates` | 10 | 13 | 2 (`canonical_scheme_id`, `duplicate_scheme_id` -> `schemes.id`) | 4 | `id` (VARCHAR 128) |
| `eligibility_rules` | 447 | 16 | 1 (`scheme_version_id` -> `scheme_versions.id`) | 3 | `id` (VARCHAR 128) |
| `feedback_events` | 0 | 6 | 0 | 1 | `id` (VARCHAR 128) |
| `ingestion_runs` | 7 | 8 | 0 | 1 | `id` (VARCHAR 128) |
| `profile_facts` | 12,185 | 14 | 1 (`session_id` -> `profile_sessions.id`) | 2 | `id` (VARCHAR 128) |
| `profile_sessions` | 968 | 7 | 0 | 1 | `id` (VARCHAR 128) |
| **`programme_discovery`** | **5,742** | 26 | 0 | 18 | `programme_id` (VARCHAR 128) |
| `rag_chunks` | 1,278 | 18 | 3 (`document_id`, `scheme_id`, `scheme_version_id`) | 5 | `id` (VARCHAR 128) |
| `rag_chunks_fts` (Virtual) | 1,228 | FTS5 | — | — | Virtual FTS5 Table |
| `rag_chunks_fts_config` | 1 | 2 | 0 | 1 | Shadow FTS5 |
| `rag_chunks_fts_content`| 1,228 | 8 | 0 | 0 | Shadow FTS5 |
| `rag_chunks_fts_data` | 293 | 2 | 0 | 0 | Shadow FTS5 |
| `rag_chunks_fts_docsize` | 1,228 | 2 | 0 | 0 | Shadow FTS5 |
| `rag_chunks_fts_idx` | 291 | 3 | 0 | 1 | Shadow FTS5 |
| `rag_documents` | 234 | 13 | 2 (`scheme_id`, `scheme_version_id`) | 4 | `id` (VARCHAR 128) |
| `rag_index_runs` | 14 | 9 | 0 | 1 | `id` (VARCHAR 128) |
| `rag_query_traces` | 5,599 | 10 | 0 | 3 | `id` (VARCHAR 128) |
| `raw_discovery_records` | 951 | 9 | 0 | 4 | `id` (VARCHAR 128) |
| `recommendation_items` | 26,091 | 10 | 1 (`recommendation_run_id` -> `recommendation_runs.id`) | 1 | `id` (VARCHAR 128) |
| `recommendation_runs` | 871 | 6 | 1 (`session_id` -> `profile_sessions.id`) | 1 | `id` (VARCHAR 128) |
| `rule_drafts` | 123 | 11 | 1 (`changeset_id` -> `scheme_changesets.id`) | 1 | `id` (VARCHAR 128) |
| `scheme_certification_dossiers` | 164 | 27 | 2 (`scheme_id`, `scheme_version_id`) | 4 | `id` (VARCHAR 128) |
| `scheme_changesets` | 76 | 12 | 3 (`ingestion_run_id`, `source_snapshot_id`, `scheme_id`) | 2 | `id` (VARCHAR 128) |
| `scheme_versions` | 178 | 24 | 1 (`scheme_id` -> `schemes.id`) | 3 | `id` (VARCHAR 128) |
| **`schemes`** | **135** | 16 | 2 (`authority_id`, `category_id`) | 3 | `id` (VARCHAR 128) |
| `source_conflicts` | 25 | 23 | 2 (`rule_id` -> `eligibility_rules.id`, `scheme_id` -> `schemes.id`) | 4 | `id` (VARCHAR 128) |
| `source_documents` | 183 | 19 | 1 (`scheme_version_id` -> `scheme_versions.id`) | 2 | `id` (VARCHAR 128) |
| `source_registries` | 203 | 28 | 2 (`authority_id` -> `authorities.id`, `scheme_id` -> `schemes.id`) | 6 | `id` (VARCHAR 128) |
| `source_snapshots` | 126 | 18 | 1 (`source_registry_id` -> `source_registries.id`) | 3 | `id` (VARCHAR 128) |

---

## 4. Key Discovery Findings

1. **Physical Master & Replica State:**  
   `data/civix.db` is the master SQLite database (58.13 MB, 14,881 pages). `d1/civix_d1.db` and `d1/test_d1.db` are identical bitwise replicas (8.50 MB, 2,175 pages, matching SHA-256 hash `efd87cfbed40bf648b9037f219cb2c33bcb8c38da49f332abb15e21b3c6c9604`).
2. **Missing Database Claim Resolved:**  
   `data/civix_baseline_pristine.db` does not physically exist. The pristine baseline reference exists on disk as an authoritative JSON audit file: `data/audits/civixai_27_reference_eligibility_baseline.json`.
3. **Database Architecture:**  
   The application maintains a dual-tier schema:
   - **National Discovery Catalogue:** `programme_discovery` (5,742 records) providing wide-area search and discovery across statutory Central and State government schemes.
   - **Certified Entitlement Kernel:** `schemes` (135 records) with full 3-NF relational normalization to `scheme_versions` (178 records), `benefits` (161 records), `eligibility_rules` (447 records), and `document_requirements` (492 records).
