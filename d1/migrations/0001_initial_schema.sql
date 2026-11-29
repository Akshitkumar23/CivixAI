-- =============================================================================
-- Cloudflare D1 Migration: 0001_initial_schema.sql
-- Native edge serverless database schema for CivixAI
-- Generated for Cloudflare D1 (SQLite compatible)
-- =============================================================================

-- 1. Canonical Schemes Registry Layer (Core concept clusters)
CREATE TABLE IF NOT EXISTS canonical_schemes (
    canonical_id TEXT PRIMARY KEY,
    canonical_name TEXT NOT NULL,
    category TEXT,
    central_or_state TEXT,
    authority TEXT,
    source_record_count INTEGER DEFAULT 1,
    primary_source_url TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    jurisdiction TEXT,
    is_welfare_scheme INTEGER DEFAULT 1,
    classification_type TEXT DEFAULT 'CITIZEN_WELFARE'
);

-- 2. National Programme Discovery Layer (5,742 statutory schemes)
CREATE TABLE IF NOT EXISTS programme_discovery (
    programme_id TEXT PRIMARY KEY NOT NULL,
    canonical_name TEXT NOT NULL,
    aliases TEXT,
    authority TEXT,
    ministry TEXT,
    department TEXT,
    jurisdiction TEXT,
    state_or_ut TEXT,
    programme_type TEXT,
    category TEXT,
    beneficiary_type TEXT,
    description TEXT,
    benefit_summary TEXT,
    application_route TEXT,
    official_url TEXT,
    currentness TEXT,
    source_status TEXT,
    eligibility_available INTEGER DEFAULT 0,
    governance_status TEXT,
    is_certified INTEGER DEFAULT 0,
    source_records TEXT,
    lineage TEXT,
    created_at TEXT,
    updated_at TEXT,
    eligibility_status TEXT,
    applicability TEXT,
    classification_type TEXT,
    is_welfare_scheme INTEGER DEFAULT 1,
    is_commercial INTEGER DEFAULT 0,
    is_administrative_service INTEGER DEFAULT 0,
    canonical_scheme_id TEXT REFERENCES canonical_schemes(canonical_id),
    description_status TEXT,
    pipeline_status_text TEXT,
    provisional_summary TEXT,
    source_verification_status TEXT DEFAULT 'VERIFIED_GOVERNMENT_SCHEME'
);

-- 3. Certified Core Schemes Layer (135 schemes)
CREATE TABLE IF NOT EXISTS schemes (
    id TEXT PRIMARY KEY NOT NULL,
    canonical_name TEXT NOT NULL,
    authority_id TEXT,
    category_id TEXT,
    scheme_level TEXT,
    programme_kind TEXT,
    status TEXT,
    is_active INTEGER DEFAULT 1,
    current_version_number INTEGER DEFAULT 1,
    popularity_score REAL DEFAULT 0.0,
    created_at TEXT,
    updated_at TEXT,
    applicant_type TEXT DEFAULT 'individual',
    beneficiary_type TEXT DEFAULT 'individual',
    audience_type TEXT DEFAULT 'DIRECT_CITIZEN_BENEFIT',
    lifecycle_status TEXT DEFAULT 'ACTIVE'
);

-- 4. Scheme Versions Layer (178 versions)
CREATE TABLE IF NOT EXISTS scheme_versions (
    id TEXT PRIMARY KEY NOT NULL,
    scheme_id TEXT NOT NULL REFERENCES schemes(id),
    version_number INTEGER DEFAULT 1,
    effective_from TEXT,
    effective_to TEXT,
    published_at TEXT,
    verified_at TEXT,
    status TEXT,
    summary TEXT,
    description TEXT,
    application_url TEXT,
    source_url TEXT,
    source_hash TEXT,
    processing_time TEXT,
    verification_status TEXT DEFAULT 'imported_unverified',
    review_notes TEXT,
    reviewed_by TEXT,
    applicant_type TEXT DEFAULT 'individual',
    beneficiary_type TEXT DEFAULT 'individual',
    audience_type TEXT DEFAULT 'DIRECT_CITIZEN_BENEFIT',
    semantic_review_status TEXT DEFAULT 'not_reviewed',
    currentness_status TEXT DEFAULT 'unknown',
    completeness_status TEXT DEFAULT 'incomplete',
    allow_institutional INTEGER DEFAULT 0
);

-- 5. Scheme Benefits Specifications (161 benefits)
CREATE TABLE IF NOT EXISTS benefits (
    id TEXT PRIMARY KEY NOT NULL,
    scheme_version_id TEXT NOT NULL REFERENCES scheme_versions(id),
    benefit_type TEXT,
    amount_type TEXT,
    fixed_amount REAL,
    min_amount REAL,
    max_amount REAL,
    percentage REAL,
    frequency TEXT,
    cap_amount REAL,
    description TEXT,
    formula TEXT,
    source_evidence_id TEXT,
    verification_status TEXT DEFAULT 'imported_unverified',
    effective_from TEXT,
    effective_to TEXT,
    tranche_number INTEGER DEFAULT 1,
    prerequisite_condition TEXT,
    interest_subsidy_percentage REAL,
    benefit_version TEXT DEFAULT '1.0.0'
);

-- 6. Document Requirements (492 document requirements)
CREATE TABLE IF NOT EXISTS document_requirements (
    id TEXT PRIMARY KEY NOT NULL,
    scheme_version_id TEXT NOT NULL REFERENCES scheme_versions(id),
    document_type TEXT NOT NULL,
    is_mandatory INTEGER DEFAULT 1,
    conditional_rule TEXT,
    alternatives TEXT,
    source_evidence_id TEXT,
    verification_status TEXT DEFAULT 'imported_unverified',
    requirement_stage TEXT DEFAULT 'application_stage',
    requirement_category TEXT DEFAULT 'mandatory'
);

-- 7. Deterministic Eligibility AST Rules (447 eligibility rules)
CREATE TABLE IF NOT EXISTS eligibility_rules (
    id TEXT PRIMARY KEY NOT NULL,
    scheme_version_id TEXT NOT NULL REFERENCES scheme_versions(id),
    rule_group TEXT,
    fact_key TEXT NOT NULL,
    operator TEXT NOT NULL,
    expected_value TEXT NOT NULL,
    mandatory INTEGER DEFAULT 1,
    reason_code TEXT NOT NULL,
    source_evidence_id TEXT,
    source_fragment TEXT,
    rule_expression TEXT,
    verification_status TEXT DEFAULT 'imported_unverified',
    effective_from TEXT,
    effective_to TEXT,
    scope TEXT DEFAULT 'applicant',
    rule_scope TEXT DEFAULT 'applicant_eligibility'
);

-- 8. Knowledge Retrieval & RAG Corpus Chunks
CREATE TABLE IF NOT EXISTS rag_chunks (
    id TEXT PRIMARY KEY NOT NULL,
    document_id TEXT NOT NULL,
    scheme_id TEXT NOT NULL REFERENCES schemes(id),
    scheme_version_id TEXT NOT NULL REFERENCES scheme_versions(id),
    section_type TEXT DEFAULT 'general',
    heading_path TEXT NOT NULL,
    content TEXT NOT NULL,
    char_length INTEGER NOT NULL,
    token_estimate INTEGER NOT NULL,
    chunk_hash TEXT NOT NULL,
    source_citation TEXT NOT NULL,
    source_url TEXT NOT NULL,
    metadata_json TEXT DEFAULT '{}',
    is_active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    generation_id TEXT,
    generation_status TEXT DEFAULT 'active',
    policy_status TEXT DEFAULT 'CURRENT_POLICY'
);

-- =============================================================================
-- HIGH-SPEED COVERING & EDGE QUERY INDEXES
-- Designed for sub-20ms edge execution on Cloudflare D1
-- =============================================================================

-- Indexes on canonical_schemes
CREATE INDEX IF NOT EXISTS idx_canonical_schemes_category ON canonical_schemes (category);
CREATE INDEX IF NOT EXISTS idx_canonical_schemes_name ON canonical_schemes (canonical_name);

-- Single-column indexes on programme_discovery
CREATE INDEX IF NOT EXISTS ix_programme_discovery_category ON programme_discovery (category);
CREATE INDEX IF NOT EXISTS ix_programme_discovery_state_or_ut ON programme_discovery (state_or_ut);
CREATE INDEX IF NOT EXISTS ix_programme_discovery_jurisdiction ON programme_discovery (jurisdiction);
CREATE INDEX IF NOT EXISTS ix_programme_discovery_eligibility_available ON programme_discovery (eligibility_available);
CREATE INDEX IF NOT EXISTS ix_prog_disc_eligibility ON programme_discovery (eligibility_available);
CREATE INDEX IF NOT EXISTS ix_programme_discovery_canonical_name ON programme_discovery (canonical_name);
CREATE INDEX IF NOT EXISTS ix_programme_discovery_programme_type ON programme_discovery (programme_type);
CREATE INDEX IF NOT EXISTS ix_programme_discovery_ministry ON programme_discovery (ministry);
CREATE INDEX IF NOT EXISTS ix_programme_discovery_authority ON programme_discovery (authority);
CREATE INDEX IF NOT EXISTS ix_programme_discovery_eligibility_status ON programme_discovery (eligibility_status);
CREATE INDEX IF NOT EXISTS ix_programme_discovery_governance_status ON programme_discovery (governance_status);
CREATE INDEX IF NOT EXISTS ix_programme_discovery_beneficiary_type ON programme_discovery (beneficiary_type);
CREATE INDEX IF NOT EXISTS ix_programme_discovery_applicability ON programme_discovery (applicability);
CREATE INDEX IF NOT EXISTS ix_programme_discovery_is_certified ON programme_discovery (is_certified);
CREATE INDEX IF NOT EXISTS ix_programme_discovery_currentness ON programme_discovery (currentness);
CREATE INDEX IF NOT EXISTS ix_prog_disc_canonical_scheme_id ON programme_discovery (canonical_scheme_id);

-- Multi-column composite covering indexes for high-concurrency faceted edge queries
CREATE INDEX IF NOT EXISTS ix_prog_disc_state_category ON programme_discovery (state_or_ut, category);
CREATE INDEX IF NOT EXISTS ix_prog_disc_type_jurisdiction ON programme_discovery (programme_type, jurisdiction);
CREATE INDEX IF NOT EXISTS ix_prog_disc_jurisdiction_state ON programme_discovery (jurisdiction, state_or_ut);
CREATE INDEX IF NOT EXISTS ix_prog_disc_ministry_state ON programme_discovery (ministry, state_or_ut);
CREATE INDEX IF NOT EXISTS ix_prog_disc_cat_elig ON programme_discovery (category, eligibility_available);
CREATE INDEX IF NOT EXISTS ix_prog_disc_covering_filter ON programme_discovery (programme_id, canonical_name, ministry, state_or_ut, category, jurisdiction);
CREATE INDEX IF NOT EXISTS ix_prog_disc_welfare_category ON programme_discovery (is_welfare_scheme, category);
CREATE INDEX IF NOT EXISTS ix_prog_disc_welfare_state ON programme_discovery (is_welfare_scheme, state_or_ut);

-- Indexes on certified schemes
CREATE INDEX IF NOT EXISTS ix_schemes_canonical_name ON schemes (canonical_name);
CREATE INDEX IF NOT EXISTS ix_schemes_category_id ON schemes (category_id);
CREATE INDEX IF NOT EXISTS ix_schemes_authority_id ON schemes (authority_id);
CREATE INDEX IF NOT EXISTS ix_schemes_status ON schemes (status, is_active);
CREATE INDEX IF NOT EXISTS ix_schemes_lifecycle_active ON schemes (lifecycle_status);
CREATE INDEX IF NOT EXISTS ix_schemes_audience_type ON schemes (audience_type);

-- Indexes on scheme_versions
CREATE INDEX IF NOT EXISTS ix_scheme_versions_scheme_id ON scheme_versions (scheme_id);
CREATE INDEX IF NOT EXISTS ix_scheme_versions_status ON scheme_versions (status);

-- Indexes on benefits, requirements, eligibility rules, and RAG chunks
CREATE INDEX IF NOT EXISTS ix_benefits_scheme_version ON benefits (scheme_version_id);
CREATE INDEX IF NOT EXISTS ix_benefits_type ON benefits (benefit_type);

CREATE INDEX IF NOT EXISTS ix_doc_req_scheme_version ON document_requirements (scheme_version_id);
CREATE INDEX IF NOT EXISTS ix_doc_req_mandatory ON document_requirements (is_mandatory);

CREATE INDEX IF NOT EXISTS ix_elig_rules_scheme_version ON eligibility_rules (scheme_version_id);
CREATE INDEX IF NOT EXISTS ix_elig_rules_fact_key ON eligibility_rules (fact_key);
CREATE INDEX IF NOT EXISTS ix_rules_verification ON eligibility_rules (verification_status);
CREATE INDEX IF NOT EXISTS ix_rules_scope ON eligibility_rules (rule_scope);

CREATE INDEX IF NOT EXISTS ix_rag_chunks_scheme_active ON rag_chunks (scheme_id, is_active);
CREATE INDEX IF NOT EXISTS ix_rag_chunks_doc_section ON rag_chunks (document_id, section_type);
CREATE INDEX IF NOT EXISTS ix_rag_chunks_hash ON rag_chunks (chunk_hash);
CREATE INDEX IF NOT EXISTS ix_rag_chunks_policy_active ON rag_chunks (policy_status);
CREATE INDEX IF NOT EXISTS ix_prog_disc_source_verif ON programme_discovery (source_verification_status);

-- =============================================================================
-- PURIFIED CITIZEN WELFARE & SEGREGATED DOMAIN CATALOGS (VIEWS)
-- Strict separation of Citizen Welfare from Commercial, Administrative,
-- Employer Programmes, Institutional Grants, and Unverified Entries.
-- =============================================================================

CREATE VIEW IF NOT EXISTS citizen_welfare_catalog AS
SELECT 
    programme_id,
    canonical_name,
    aliases,
    authority,
    ministry,
    department,
    jurisdiction,
    state_or_ut,
    programme_type,
    category,
    beneficiary_type,
    description,
    benefit_summary,
    application_route,
    official_url,
    currentness,
    source_status,
    eligibility_available,
    governance_status,
    is_certified,
    canonical_scheme_id,
    description_status,
    classification_type,
    is_welfare_scheme,
    is_commercial,
    is_administrative_service,
    source_verification_status
FROM programme_discovery
WHERE is_certified = 1;

CREATE TABLE IF NOT EXISTS historical_schemes_archive (
    id VARCHAR(128) PRIMARY KEY,
    canonical_name VARCHAR(255) NOT NULL,
    authority_id VARCHAR(64),
    category_id VARCHAR(64),
    scheme_level VARCHAR(32),
    programme_kind VARCHAR(32),
    status VARCHAR(32),
    is_active BOOLEAN,
    current_version_number INTEGER,
    popularity_score FLOAT,
    created_at DATETIME,
    updated_at DATETIME,
    applicant_type VARCHAR(64),
    beneficiary_type VARCHAR(64),
    audience_type VARCHAR(64),
    lifecycle_status VARCHAR(32)
);

CREATE TABLE IF NOT EXISTS unverified_programmes_archive (
    programme_id VARCHAR(128) PRIMARY KEY,
    canonical_name VARCHAR(255) NOT NULL,
    aliases TEXT,
    authority VARCHAR(255),
    ministry VARCHAR(255),
    department VARCHAR(255),
    jurisdiction VARCHAR(32),
    state_or_ut VARCHAR(64),
    programme_type VARCHAR(64),
    category VARCHAR(128),
    beneficiary_type VARCHAR(64),
    description TEXT,
    benefit_summary TEXT,
    application_route VARCHAR(255),
    official_url VARCHAR(1024),
    currentness VARCHAR(32),
    source_status VARCHAR(64),
    eligibility_available BOOLEAN,
    governance_status VARCHAR(64),
    is_certified BOOLEAN,
    source_records TEXT,
    lineage TEXT,
    created_at DATETIME,
    updated_at DATETIME,
    eligibility_status TEXT,
    applicability TEXT,
    classification_type VARCHAR(64),
    is_welfare_scheme INTEGER,
    is_commercial INTEGER,
    is_administrative_service INTEGER,
    canonical_scheme_id VARCHAR(128),
    description_status VARCHAR(32),
    pipeline_status_text TEXT,
    provisional_summary TEXT,
    source_verification_status TEXT
);

CREATE VIEW IF NOT EXISTS schemes_awaiting_verification AS
SELECT 
    programme_id,
    canonical_name,
    aliases,
    authority,
    ministry,
    department,
    jurisdiction,
    state_or_ut,
    programme_type,
    category,
    beneficiary_type,
    description,
    benefit_summary,
    application_route,
    official_url,
    currentness,
    source_status,
    eligibility_available,
    governance_status,
    is_certified,
    canonical_scheme_id,
    description_status,
    classification_type,
    is_welfare_scheme,
    is_commercial,
    is_administrative_service,
    source_verification_status
FROM programme_discovery
WHERE source_verification_status = 'NEEDS_SOURCE_VERIFICATION';

CREATE VIEW IF NOT EXISTS employer_programmes_catalog AS
SELECT 
    programme_id,
    canonical_name,
    aliases,
    authority,
    ministry,
    department,
    jurisdiction,
    state_or_ut,
    programme_type,
    category,
    beneficiary_type,
    description,
    benefit_summary,
    application_route,
    official_url,
    currentness,
    source_status,
    eligibility_available,
    governance_status,
    canonical_scheme_id,
    classification_type,
    eligibility_status,
    source_verification_status
FROM programme_discovery
WHERE classification_type = 'EMPLOYER_PROGRAMME'
   OR eligibility_status = 'EMPLOYER_ONLY';

CREATE VIEW IF NOT EXISTS institutional_grants_catalog AS
SELECT 
    programme_id,
    canonical_name,
    aliases,
    authority,
    ministry,
    department,
    jurisdiction,
    state_or_ut,
    programme_type,
    category,
    beneficiary_type,
    description,
    benefit_summary,
    application_route,
    official_url,
    currentness,
    source_status,
    eligibility_available,
    governance_status,
    canonical_scheme_id,
    classification_type,
    eligibility_status,
    source_verification_status
FROM programme_discovery
WHERE classification_type = 'INSTITUTIONAL_GRANT'
   OR eligibility_status = 'INSTITUTIONAL_ONLY';

CREATE VIEW IF NOT EXISTS administrative_services_catalog AS
SELECT 
    programme_id,
    canonical_name,
    aliases,
    authority,
    ministry,
    department,
    jurisdiction,
    state_or_ut,
    programme_type,
    category,
    beneficiary_type,
    description,
    benefit_summary,
    application_route,
    official_url,
    currentness,
    source_status,
    eligibility_available,
    governance_status,
    canonical_scheme_id,
    classification_type,
    eligibility_status,
    source_verification_status
FROM programme_discovery
WHERE classification_type = 'ADMINISTRATIVE_SERVICE'
   OR is_administrative_service = 1;

CREATE VIEW IF NOT EXISTS commercial_products_catalog AS
SELECT 
    programme_id,
    canonical_name,
    aliases,
    authority,
    ministry,
    department,
    jurisdiction,
    state_or_ut,
    programme_type,
    category,
    beneficiary_type,
    description,
    benefit_summary,
    application_route,
    official_url,
    currentness,
    source_status,
    eligibility_available,
    governance_status,
    canonical_scheme_id,
    classification_type,
    eligibility_status,
    source_verification_status
FROM programme_discovery
WHERE classification_type = 'COMMERCIAL_PRODUCT'
   OR is_commercial = 1;

