-- CivixAI: Expanded Uttar Pradesh Pilot Migration
-- Adds/Updates 18 verified statutory UP welfare schemes (total 24 UP schemes)
-- Fully idempotent with INSERT OR REPLACE and archive cleanup

INSERT OR REPLACE INTO canonical_schemes (canonical_id, canonical_name, category, central_or_state, authority, jurisdiction, is_welfare_scheme, classification_type) VALUES ('npi_dpyup', 'Uttar Pradesh Divyang Pension Yojana', 'Disability & Special Ability', 'state', 'Department of Empowerment of Persons with Disabilities, Government of Uttar Pradesh', 'STATE', 1, 'WELFARE_SCHEME');
INSERT OR REPLACE INTO schemes (id, canonical_name, authority_id, category_id, scheme_level, programme_kind, status, is_active, current_version_number, popularity_score, applicant_type, beneficiary_type, audience_type, lifecycle_status) VALUES ('npi_dpyup', 'Uttar Pradesh Divyang Pension Yojana', 'auth_up_divyangjan_sashaktikaran_vibha', 'cat_disability_and_special_ability', 'state', 'DIRECT_BENEFIT', 'ACTIVE', 1, 1, 90.0, 'CITIZEN', 'individual', 'INDIVIDUAL', 'ACTIVE');
INSERT OR REPLACE INTO scheme_versions (id, scheme_id, version_number, status, summary, description, application_url, source_url, verification_status, applicant_type, beneficiary_type, audience_type, semantic_review_status, currentness_status, completeness_status, allow_institutional) VALUES ('sv_npi_dpyup_v1', 'npi_dpyup', 1, 'ACTIVE', 'Social security monthly pension scheme by Government of Uttar Pradesh providing direct monthly financial assistance of ₹1,000 via DBT to differently-abled citizens with 40% or more disability living in rural and urban areas of Uttar Pradesh.', 'Social security monthly pension scheme by Government of Uttar Pradesh providing direct monthly financial assistance of ₹1,000 via DBT to differently-abled citizens with 40% or more disability living in rural and urban areas of Uttar Pradesh.', 'https://sspy-up.gov.in', 'https://sspy-up.gov.in', 'STATUTORY_VERIFIED', 'individual', 'individual', 'DIRECT_CITIZEN_BENEFIT', 'not_reviewed', 'unknown', 'incomplete', 0);
DELETE FROM eligibility_rules WHERE scheme_version_id = 'sv_npi_dpyup_v1';
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_npi_dpyup_1', 'sv_npi_dpyup_v1', 'statutory', 'state', '==', '"Uttar Pradesh"', 1, 'STATUTORY_CRITERIA', 'Applicant must be a permanent resident of Uttar Pradesh', 'state == ''Uttar Pradesh''', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_npi_dpyup_2', 'sv_npi_dpyup_v1', 'statutory', 'has_disability', '==', 'true', 1, 'STATUTORY_CRITERIA', 'Applicant must be a person with benchmark disability', 'has_disability == true', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_npi_dpyup_3', 'sv_npi_dpyup_v1', 'statutory', 'disability_percentage', '>=', '40', 1, 'STATUTORY_CRITERIA', 'Disability percentage must be 40% or higher as certified by CMO', 'disability_percentage >= 40', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_npi_dpyup_4', 'sv_npi_dpyup_v1', 'statutory', 'age', '>=', '18', 1, 'STATUTORY_CRITERIA', 'Applicant must be 18 years of age or older', 'age >= 18', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_npi_dpyup_5', 'sv_npi_dpyup_v1', 'statutory', 'annual_income', '<=', '56460', 1, 'STATUTORY_CRITERIA', 'Annual family income must not exceed ₹46,080 (rural) or ₹56,460 (urban)', 'annual_income <= 56460', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
DELETE FROM benefits WHERE scheme_version_id = 'sv_npi_dpyup_v1';
INSERT INTO benefits (id, scheme_version_id, benefit_type, amount_type, fixed_amount, min_amount, max_amount, percentage, frequency, description, verification_status, tranche_number, benefit_version) VALUES ('ben_npi_dpyup_1', 'sv_npi_dpyup_v1', 'CASH_TRANSFER', 'FIXED', 1000.0, NULL, NULL, NULL, 'MONTHLY', 'Direct monthly pension assistance of ₹1,000 disbursed quarterly', 'STATUTORY_VERIFIED', 1, '1.0.0');
DELETE FROM document_requirements WHERE scheme_version_id = 'sv_npi_dpyup_v1';
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_dpyup_1', 'sv_npi_dpyup_v1', 'Disability Certificate (minimum 40% certified by CMO)', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_dpyup_2', 'sv_npi_dpyup_v1', 'Aadhaar Card', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_dpyup_3', 'sv_npi_dpyup_v1', 'Uttar Pradesh Domicile Certificate', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_dpyup_4', 'sv_npi_dpyup_v1', 'Income Certificate', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_dpyup_5', 'sv_npi_dpyup_v1', 'Bank Account Passbook', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
DELETE FROM unverified_programmes_archive WHERE programme_id = 'npi_dpyup';
INSERT OR REPLACE INTO programme_discovery (
        programme_id, canonical_name, aliases, authority, ministry, department,
        jurisdiction, state_or_ut, programme_type, category, beneficiary_type,
        description, benefit_summary, application_route, official_url,
        currentness, source_status, eligibility_available, governance_status,
        is_certified, source_records, lineage, created_at, updated_at,
        eligibility_status, applicability, classification_type, is_welfare_scheme,
        is_commercial, is_administrative_service, canonical_scheme_id,
        description_status, pipeline_status_text, provisional_summary, source_verification_status
    ) VALUES (
        'npi_dpyup', 'Uttar Pradesh Divyang Pension Yojana', '["Uttar Pradesh Divyang Pension Yojana"]', 'Department of Empowerment of Persons with Disabilities, Government of Uttar Pradesh', 'Ministry of Divyangjan Empowerment, Government of Uttar Pradesh', 'Divyangjan Sashaktikaran Vibhag',
        'STATE', 'Uttar Pradesh', 'PENSION', 'Disability & Special Ability', 'individual',
        'Social security monthly pension scheme by Government of Uttar Pradesh providing direct monthly financial assistance of ₹1,000 via DBT to differently-abled citizens with 40% or more disability living in rural and urban areas of Uttar Pradesh.', '₹1,000 per month (₹3,000 quarterly) direct bank transfer into beneficiary account.', 'Online via UP SSPY Portal (https://sspy-up.gov.in)', 'https://sspy-up.gov.in',
        'ACTIVE', 'SOURCE_VERIFIED', 1, 'CERTIFIED_PUBLISHED',
        1, '["npi_dpyup"]', '{"source": "OFFICIAL_UP_GOV"}', datetime('now'), datetime('now'),
        'ELIGIBILITY_READY', 'CITIZEN', 'WELFARE_SCHEME', 1,
        0, 0, 'npi_dpyup',
        'OFFICIAL_VERIFIED', 'AUTHENTIC_OFFICIAL_METADATA', NULL, 'VERIFIED_ACTIVE'
    );

INSERT OR REPLACE INTO canonical_schemes (canonical_id, canonical_name, category, central_or_state, authority, jurisdiction, is_welfare_scheme, classification_type) VALUES ('npi_kdky', 'Mukhya Mantri Krishak Durghatna Kalyan Yojana', 'Agriculture, Rural & Environment', 'state', 'Revenue & Agriculture Department, Government of Uttar Pradesh', 'STATE', 1, 'WELFARE_SCHEME');
INSERT OR REPLACE INTO schemes (id, canonical_name, authority_id, category_id, scheme_level, programme_kind, status, is_active, current_version_number, popularity_score, applicant_type, beneficiary_type, audience_type, lifecycle_status) VALUES ('npi_kdky', 'Mukhya Mantri Krishak Durghatna Kalyan Yojana', 'auth_up_krishak_kalyan_division', 'cat_agriculture,_rural_and_environme', 'state', 'DIRECT_BENEFIT', 'ACTIVE', 1, 1, 90.0, 'CITIZEN', 'farmer', 'INDIVIDUAL', 'ACTIVE');
INSERT OR REPLACE INTO scheme_versions (id, scheme_id, version_number, status, summary, description, application_url, source_url, verification_status, applicant_type, beneficiary_type, audience_type, semantic_review_status, currentness_status, completeness_status, allow_institutional) VALUES ('sv_npi_kdky_v1', 'npi_kdky', 1, 'ACTIVE', 'Accident welfare and social security scheme for farmers and agricultural laborers in Uttar Pradesh providing up to ₹5,00,000 financial compensation to the family in the event of accidental death or permanent disability.', 'Accident welfare and social security scheme for farmers and agricultural laborers in Uttar Pradesh providing up to ₹5,00,000 financial compensation to the family in the event of accidental death or permanent disability.', 'https://agridarshan.up.gov.in', 'https://agridarshan.up.gov.in', 'STATUTORY_VERIFIED', 'individual', 'farmer', 'DIRECT_CITIZEN_BENEFIT', 'not_reviewed', 'unknown', 'incomplete', 0);
DELETE FROM eligibility_rules WHERE scheme_version_id = 'sv_npi_kdky_v1';
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_npi_kdky_1', 'sv_npi_kdky_v1', 'statutory', 'state', '==', '"Uttar Pradesh"', 1, 'STATUTORY_CRITERIA', 'Applicant must be a permanent resident of Uttar Pradesh', 'state == ''Uttar Pradesh''', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_npi_kdky_2', 'sv_npi_kdky_v1', 'statutory', 'occupation', '==', '"farmer"', 1, 'STATUTORY_CRITERIA', 'Applicant must be a farmer, sharecropper, or registered agricultural worker', 'occupation == ''farmer''', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_npi_kdky_3', 'sv_npi_kdky_v1', 'statutory', 'age', '>=', '18', 1, 'STATUTORY_CRITERIA', 'Applicant must be between 18 and 70 years of age', 'age >= 18 and age <= 70', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_npi_kdky_4', 'sv_npi_kdky_v1', 'statutory', 'age', '<=', '70', 1, 'STATUTORY_CRITERIA', 'Applicant must be between 18 and 70 years of age', 'age <= 70', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
DELETE FROM benefits WHERE scheme_version_id = 'sv_npi_kdky_v1';
INSERT INTO benefits (id, scheme_version_id, benefit_type, amount_type, fixed_amount, min_amount, max_amount, percentage, frequency, description, verification_status, tranche_number, benefit_version) VALUES ('ben_npi_kdky_1', 'sv_npi_kdky_v1', 'COMPENSATION', 'VARIABLE', NULL, 100000.0, 500000.0, NULL, 'ONE_TIME', 'Ex-gratia financial assistance of up to ₹5,00,000 for accidental death or total disability', 'STATUTORY_VERIFIED', 1, '1.0.0');
DELETE FROM document_requirements WHERE scheme_version_id = 'sv_npi_kdky_v1';
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_kdky_1', 'sv_npi_kdky_v1', 'Aadhaar Card of Farmer', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_kdky_2', 'sv_npi_kdky_v1', 'Khatauni / Land Revenue Record / Sharecropper Proof', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_kdky_3', 'sv_npi_kdky_v1', 'Age Proof (18-70 years)', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_kdky_4', 'sv_npi_kdky_v1', 'Accident FIR / Post-Mortem / Medical Disability Certificate', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_kdky_5', 'sv_npi_kdky_v1', 'Nominee Bank Account Details', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
DELETE FROM unverified_programmes_archive WHERE programme_id = 'npi_kdky';
INSERT OR REPLACE INTO programme_discovery (
        programme_id, canonical_name, aliases, authority, ministry, department,
        jurisdiction, state_or_ut, programme_type, category, beneficiary_type,
        description, benefit_summary, application_route, official_url,
        currentness, source_status, eligibility_available, governance_status,
        is_certified, source_records, lineage, created_at, updated_at,
        eligibility_status, applicability, classification_type, is_welfare_scheme,
        is_commercial, is_administrative_service, canonical_scheme_id,
        description_status, pipeline_status_text, provisional_summary, source_verification_status
    ) VALUES (
        'npi_kdky', 'Mukhya Mantri Krishak Durghatna Kalyan Yojana', '["Mukhya Mantri Krishak Durghatna Kalyan Yojana"]', 'Revenue & Agriculture Department, Government of Uttar Pradesh', 'Revenue Department, Government of Uttar Pradesh', 'Krishak Kalyan Division',
        'STATE', 'Uttar Pradesh', 'INSURANCE', 'Agriculture, Rural & Environment', 'farmer',
        'Accident welfare and social security scheme for farmers and agricultural laborers in Uttar Pradesh providing up to ₹5,00,000 financial compensation to the family in the event of accidental death or permanent disability.', 'Up to ₹5,00,000 direct ex-gratia compensation for accidental death or permanent disability.', 'Online via District Tehsil / UP Revenue Department Portal', 'https://agridarshan.up.gov.in',
        'ACTIVE', 'SOURCE_VERIFIED', 1, 'CERTIFIED_PUBLISHED',
        1, '["npi_kdky"]', '{"source": "OFFICIAL_UP_GOV"}', datetime('now'), datetime('now'),
        'ELIGIBILITY_READY', 'CITIZEN', 'WELFARE_SCHEME', 1,
        0, 0, 'npi_kdky',
        'OFFICIAL_VERIFIED', 'AUTHENTIC_OFFICIAL_METADATA', NULL, 'VERIFIED_ACTIVE'
    );

INSERT OR REPLACE INTO canonical_schemes (canonical_id, canonical_name, category, central_or_state, authority, jurisdiction, is_welfare_scheme, classification_type) VALUES ('myscheme_ksy', 'UP Mukhya Mantri Kanya Sumangala Yojana', 'Women and Child', 'state', 'Department of Women and Child Development, Government of Uttar Pradesh', 'STATE', 1, 'WELFARE_SCHEME');
INSERT OR REPLACE INTO schemes (id, canonical_name, authority_id, category_id, scheme_level, programme_kind, status, is_active, current_version_number, popularity_score, applicant_type, beneficiary_type, audience_type, lifecycle_status) VALUES ('myscheme_ksy', 'UP Mukhya Mantri Kanya Sumangala Yojana', 'auth_up_mahila_kalyan_directorate', 'cat_women_and_child', 'state', 'DIRECT_BENEFIT', 'ACTIVE', 1, 1, 90.0, 'CITIZEN', 'individual', 'INDIVIDUAL', 'ACTIVE');
INSERT OR REPLACE INTO scheme_versions (id, scheme_id, version_number, status, summary, description, application_url, source_url, verification_status, applicant_type, beneficiary_type, audience_type, semantic_review_status, currentness_status, completeness_status, allow_institutional) VALUES ('sv_myscheme_ksy_v1', 'myscheme_ksy', 1, 'ACTIVE', 'Flagship conditional cash transfer welfare scheme in Uttar Pradesh designed to eliminate female foeticide, promote education of girl children, and prevent child marriage by providing ₹25,000 phased financial assistance across 6 educational and health milestones.', 'Flagship conditional cash transfer welfare scheme in Uttar Pradesh designed to eliminate female foeticide, promote education of girl children, and prevent child marriage by providing ₹25,000 phased financial assistance across 6 educational and health milestones.', 'https://mksy.up.gov.in', 'https://mksy.up.gov.in', 'STATUTORY_VERIFIED', 'individual', 'individual', 'DIRECT_CITIZEN_BENEFIT', 'not_reviewed', 'unknown', 'incomplete', 0);
DELETE FROM eligibility_rules WHERE scheme_version_id = 'sv_myscheme_ksy_v1';
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_myscheme_ksy_1', 'sv_myscheme_ksy_v1', 'statutory', 'state', '==', '"Uttar Pradesh"', 1, 'STATUTORY_CRITERIA', 'Family must be permanent residents of Uttar Pradesh', 'state == ''Uttar Pradesh''', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_myscheme_ksy_2', 'sv_myscheme_ksy_v1', 'statutory', 'gender', '==', '"FEMALE"', 1, 'STATUTORY_CRITERIA', 'Beneficiary must be a girl child', 'gender == ''FEMALE''', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_myscheme_ksy_3', 'sv_myscheme_ksy_v1', 'statutory', 'annual_income', '<=', '300000', 1, 'STATUTORY_CRITERIA', 'Annual family income must not exceed ₹3,00,000', 'annual_income <= 300000', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
DELETE FROM benefits WHERE scheme_version_id = 'sv_myscheme_ksy_v1';
INSERT INTO benefits (id, scheme_version_id, benefit_type, amount_type, fixed_amount, min_amount, max_amount, percentage, frequency, description, verification_status, tranche_number, benefit_version) VALUES ('ben_myscheme_ksy_1', 'sv_myscheme_ksy_v1', 'CASH_TRANSFER', 'VARIABLE', 25000.0, 2000.0, 25000.0, NULL, 'PHASED', 'Phased financial support of ₹25,000 transferred directly via DBT across 6 growth milestones', 'STATUTORY_VERIFIED', 1, '1.0.0');
DELETE FROM document_requirements WHERE scheme_version_id = 'sv_myscheme_ksy_v1';
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_ksy_1', 'sv_myscheme_ksy_v1', 'Birth Certificate of Girl Child', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_ksy_2', 'sv_myscheme_ksy_v1', 'Aadhaar Card of Parents/Guardian', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_ksy_3', 'sv_myscheme_ksy_v1', 'Uttar Pradesh Domicile / Residence Certificate', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_ksy_4', 'sv_myscheme_ksy_v1', 'Annual Income Certificate (below ₹3 Lakh)', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_ksy_5', 'sv_myscheme_ksy_v1', 'Bank Passbook of Mother/Girl Child', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
DELETE FROM unverified_programmes_archive WHERE programme_id = 'myscheme_ksy';
INSERT OR REPLACE INTO programme_discovery (
        programme_id, canonical_name, aliases, authority, ministry, department,
        jurisdiction, state_or_ut, programme_type, category, beneficiary_type,
        description, benefit_summary, application_route, official_url,
        currentness, source_status, eligibility_available, governance_status,
        is_certified, source_records, lineage, created_at, updated_at,
        eligibility_status, applicability, classification_type, is_welfare_scheme,
        is_commercial, is_administrative_service, canonical_scheme_id,
        description_status, pipeline_status_text, provisional_summary, source_verification_status
    ) VALUES (
        'myscheme_ksy', 'UP Mukhya Mantri Kanya Sumangala Yojana', '["UP Mukhya Mantri Kanya Sumangala Yojana"]', 'Department of Women and Child Development, Government of Uttar Pradesh', 'Ministry of Women Welfare, Government of Uttar Pradesh', 'Mahila Kalyan Directorate',
        'STATE', 'Uttar Pradesh', 'GRANT', 'Women and Child', 'individual',
        'Flagship conditional cash transfer welfare scheme in Uttar Pradesh designed to eliminate female foeticide, promote education of girl children, and prevent child marriage by providing ₹25,000 phased financial assistance across 6 educational and health milestones.', '₹25,000 total phased financial grant from birth to graduation across 6 stages (Stage 1: ₹5,000, Stage 2: ₹2,000, Stage 3: ₹3,000, Stage 4: ₹3,000, Stage 5: ₹5,000, Stage 6: ₹7,000).', 'Online via UP Kanya Sumangala Portal (https://mksy.up.gov.in)', 'https://mksy.up.gov.in',
        'ACTIVE', 'SOURCE_VERIFIED', 1, 'CERTIFIED_PUBLISHED',
        1, '["myscheme_ksy"]', '{"source": "OFFICIAL_UP_GOV"}', datetime('now'), datetime('now'),
        'ELIGIBILITY_READY', 'CITIZEN', 'WELFARE_SCHEME', 1,
        0, 0, 'myscheme_ksy',
        'OFFICIAL_VERIFIED', 'AUTHENTIC_OFFICIAL_METADATA', NULL, 'VERIFIED_ACTIVE'
    );

INSERT OR REPLACE INTO canonical_schemes (canonical_id, canonical_name, category, central_or_state, authority, jurisdiction, is_welfare_scheme, classification_type) VALUES ('myscheme_msvy', 'UP Mukhya Mantri Samuhik Vivah Yojana', 'Social welfare & Empowerment', 'state', 'Social Welfare Department, Government of Uttar Pradesh', 'STATE', 1, 'WELFARE_SCHEME');
INSERT OR REPLACE INTO schemes (id, canonical_name, authority_id, category_id, scheme_level, programme_kind, status, is_active, current_version_number, popularity_score, applicant_type, beneficiary_type, audience_type, lifecycle_status) VALUES ('myscheme_msvy', 'UP Mukhya Mantri Samuhik Vivah Yojana', 'auth_up_social_welfare_department', 'cat_social_welfare_and_empowerment', 'state', 'DIRECT_BENEFIT', 'ACTIVE', 1, 1, 90.0, 'CITIZEN', 'individual', 'INDIVIDUAL', 'ACTIVE');
INSERT OR REPLACE INTO scheme_versions (id, scheme_id, version_number, status, summary, description, application_url, source_url, verification_status, applicant_type, beneficiary_type, audience_type, semantic_review_status, currentness_status, completeness_status, allow_institutional) VALUES ('sv_myscheme_msvy_v1', 'myscheme_msvy', 1, 'ACTIVE', 'Mass marriage welfare scheme by Government of Uttar Pradesh providing ₹1,01,000 per couple financial assistance for marriages of daughters belonging to economically weaker families of all communities.', 'Mass marriage welfare scheme by Government of Uttar Pradesh providing ₹1,01,000 per couple financial assistance for marriages of daughters belonging to economically weaker families of all communities.', 'https://samuhikvivah.upsdc.gov.in', 'https://samuhikvivah.upsdc.gov.in', 'STATUTORY_VERIFIED', 'individual', 'individual', 'DIRECT_CITIZEN_BENEFIT', 'not_reviewed', 'unknown', 'incomplete', 0);
DELETE FROM eligibility_rules WHERE scheme_version_id = 'sv_myscheme_msvy_v1';
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_myscheme_msvy_1', 'sv_myscheme_msvy_v1', 'statutory', 'state', '==', '"Uttar Pradesh"', 1, 'STATUTORY_CRITERIA', 'Applicants must be permanent residents of Uttar Pradesh', 'state == ''Uttar Pradesh''', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_myscheme_msvy_2', 'sv_myscheme_msvy_v1', 'statutory', 'annual_income', '<=', '200000', 1, 'STATUTORY_CRITERIA', 'Annual family income must not exceed ₹2,00,000', 'annual_income <= 200000', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_myscheme_msvy_3', 'sv_myscheme_msvy_v1', 'statutory', 'daughter_age', '>=', '18', 1, 'STATUTORY_CRITERIA', 'Bride must be at least 18 years old and groom at least 21 years old', 'daughter_age >= 18', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
DELETE FROM benefits WHERE scheme_version_id = 'sv_myscheme_msvy_v1';
INSERT INTO benefits (id, scheme_version_id, benefit_type, amount_type, fixed_amount, min_amount, max_amount, percentage, frequency, description, verification_status, tranche_number, benefit_version) VALUES ('ben_myscheme_msvy_1', 'sv_myscheme_msvy_v1', 'CASH_TRANSFER', 'FIXED', 101000.0, NULL, NULL, NULL, 'ONE_TIME', 'Total marriage assistance of ₹1,01,000 per couple (₹65,000 DBT to bride + ₹21,000 gifts + ₹15,000 event)', 'STATUTORY_VERIFIED', 1, '1.0.0');
DELETE FROM document_requirements WHERE scheme_version_id = 'sv_myscheme_msvy_v1';
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_msvy_1', 'sv_myscheme_msvy_v1', 'Aadhaar Card of Bride and Groom', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_msvy_2', 'sv_myscheme_msvy_v1', 'Age Proof (18+ for bride, 21+ for groom)', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_msvy_3', 'sv_myscheme_msvy_v1', 'Uttar Pradesh Domicile Certificate', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_msvy_4', 'sv_myscheme_msvy_v1', 'Income Certificate (below ₹2 Lakh)', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_msvy_5', 'sv_myscheme_msvy_v1', 'Bank Account Details of Bride', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
DELETE FROM unverified_programmes_archive WHERE programme_id = 'myscheme_msvy';
INSERT OR REPLACE INTO programme_discovery (
        programme_id, canonical_name, aliases, authority, ministry, department,
        jurisdiction, state_or_ut, programme_type, category, beneficiary_type,
        description, benefit_summary, application_route, official_url,
        currentness, source_status, eligibility_available, governance_status,
        is_certified, source_records, lineage, created_at, updated_at,
        eligibility_status, applicability, classification_type, is_welfare_scheme,
        is_commercial, is_administrative_service, canonical_scheme_id,
        description_status, pipeline_status_text, provisional_summary, source_verification_status
    ) VALUES (
        'myscheme_msvy', 'UP Mukhya Mantri Samuhik Vivah Yojana', '["UP Mukhya Mantri Samuhik Vivah Yojana"]', 'Social Welfare Department, Government of Uttar Pradesh', 'Ministry of Social Welfare, Government of Uttar Pradesh', 'Social Welfare Department',
        'STATE', 'Uttar Pradesh', 'GRANT', 'Social welfare & Empowerment', 'individual',
        'Mass marriage welfare scheme by Government of Uttar Pradesh providing ₹1,01,000 per couple financial assistance for marriages of daughters belonging to economically weaker families of all communities.', '₹1,01,000 grant per couple: ₹65,000 DBT to bride, ₹21,000 marriage materials/ornaments, ₹15,000 organization cost.', 'Online via UP Samuhik Vivah Portal (https://samuhikvivah.upsdc.gov.in) / District Social Welfare Office', 'https://samuhikvivah.upsdc.gov.in',
        'ACTIVE', 'SOURCE_VERIFIED', 1, 'CERTIFIED_PUBLISHED',
        1, '["myscheme_msvy"]', '{"source": "OFFICIAL_UP_GOV"}', datetime('now'), datetime('now'),
        'ELIGIBILITY_READY', 'CITIZEN', 'WELFARE_SCHEME', 1,
        0, 0, 'myscheme_msvy',
        'OFFICIAL_VERIFIED', 'AUTHENTIC_OFFICIAL_METADATA', NULL, 'VERIFIED_ACTIVE'
    );

INSERT OR REPLACE INTO canonical_schemes (canonical_id, canonical_name, category, central_or_state, authority, jurisdiction, is_welfare_scheme, classification_type) VALUES ('myscheme_mmyuva', 'Mukhya Mantri Yuva Udyami Vikas Abhiyan (CM-YUVA)', 'Business & Entrepreneurship', 'state', 'Department of MSME & Export Promotion, Government of Uttar Pradesh', 'STATE', 1, 'WELFARE_SCHEME');
INSERT OR REPLACE INTO schemes (id, canonical_name, authority_id, category_id, scheme_level, programme_kind, status, is_active, current_version_number, popularity_score, applicant_type, beneficiary_type, audience_type, lifecycle_status) VALUES ('myscheme_mmyuva', 'Mukhya Mantri Yuva Udyami Vikas Abhiyan (CM-YUVA)', 'auth_up_directorate_of_industries', 'cat_business_and_entrepreneurship', 'state', 'DIRECT_BENEFIT', 'ACTIVE', 1, 1, 90.0, 'CITIZEN', 'individual', 'INDIVIDUAL', 'ACTIVE');
INSERT OR REPLACE INTO scheme_versions (id, scheme_id, version_number, status, summary, description, application_url, source_url, verification_status, applicant_type, beneficiary_type, audience_type, semantic_review_status, currentness_status, completeness_status, allow_institutional) VALUES ('sv_myscheme_mmyuva_v1', 'myscheme_mmyuva', 1, 'ACTIVE', 'Youth entrepreneurship mission by Government of Uttar Pradesh providing interest-free loans of up to ₹5,00,000 for project setup in the first phase, and up to ₹10,00,000 in the second phase, with 100% CGTMSE credit guarantee coverage.', 'Youth entrepreneurship mission by Government of Uttar Pradesh providing interest-free loans of up to ₹5,00,000 for project setup in the first phase, and up to ₹10,00,000 in the second phase, with 100% CGTMSE credit guarantee coverage.', 'https://msme.up.gov.in', 'https://msme.up.gov.in', 'STATUTORY_VERIFIED', 'individual', 'individual', 'DIRECT_CITIZEN_BENEFIT', 'not_reviewed', 'unknown', 'incomplete', 0);
DELETE FROM eligibility_rules WHERE scheme_version_id = 'sv_myscheme_mmyuva_v1';
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_myscheme_mmyuva_1', 'sv_myscheme_mmyuva_v1', 'statutory', 'state', '==', '"Uttar Pradesh"', 1, 'STATUTORY_CRITERIA', 'Applicant must be a domicile resident of Uttar Pradesh', 'state == ''Uttar Pradesh''', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_myscheme_mmyuva_2', 'sv_myscheme_mmyuva_v1', 'statutory', 'age', '>=', '18', 1, 'STATUTORY_CRITERIA', 'Applicant must be between 18 and 40 years of age', 'age >= 18 and age <= 40', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_myscheme_mmyuva_3', 'sv_myscheme_mmyuva_v1', 'statutory', 'age', '<=', '40', 1, 'STATUTORY_CRITERIA', 'Applicant must be between 18 and 40 years of age', 'age <= 40', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
DELETE FROM benefits WHERE scheme_version_id = 'sv_myscheme_mmyuva_v1';
INSERT INTO benefits (id, scheme_version_id, benefit_type, amount_type, fixed_amount, min_amount, max_amount, percentage, frequency, description, verification_status, tranche_number, benefit_version) VALUES ('ben_myscheme_mmyuva_1', 'sv_myscheme_mmyuva_v1', 'SUBSIDIZED_LOAN', 'VARIABLE', 500000.0, 50000.0, 500000.0, NULL, 'ONE_TIME', 'Interest-free micro-enterprise loan up to ₹5,00,000 with government guarantee', 'STATUTORY_VERIFIED', 1, '1.0.0');
DELETE FROM document_requirements WHERE scheme_version_id = 'sv_myscheme_mmyuva_v1';
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_mmyuva_1', 'sv_myscheme_mmyuva_v1', 'Aadhaar Card', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_mmyuva_2', 'sv_myscheme_mmyuva_v1', 'Proof of Educational Qualification (minimum 8th Pass)', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_mmyuva_3', 'sv_myscheme_mmyuva_v1', 'Detailed Project Report / Business Proposal', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_mmyuva_4', 'sv_myscheme_mmyuva_v1', 'Uttar Pradesh Domicile Certificate', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_mmyuva_5', 'sv_myscheme_mmyuva_v1', 'Bank Account Details', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
DELETE FROM unverified_programmes_archive WHERE programme_id = 'myscheme_mmyuva';
INSERT OR REPLACE INTO programme_discovery (
        programme_id, canonical_name, aliases, authority, ministry, department,
        jurisdiction, state_or_ut, programme_type, category, beneficiary_type,
        description, benefit_summary, application_route, official_url,
        currentness, source_status, eligibility_available, governance_status,
        is_certified, source_records, lineage, created_at, updated_at,
        eligibility_status, applicability, classification_type, is_welfare_scheme,
        is_commercial, is_administrative_service, canonical_scheme_id,
        description_status, pipeline_status_text, provisional_summary, source_verification_status
    ) VALUES (
        'myscheme_mmyuva', 'Mukhya Mantri Yuva Udyami Vikas Abhiyan (CM-YUVA)', '["Mukhya Mantri Yuva Udyami Vikas Abhiyan (CM-YUVA)"]', 'Department of MSME & Export Promotion, Government of Uttar Pradesh', 'Ministry of Micro, Small and Medium Enterprises, Government of Uttar Pradesh', 'Directorate of Industries',
        'STATE', 'Uttar Pradesh', 'LOAN', 'Business & Entrepreneurship', 'individual',
        'Youth entrepreneurship mission by Government of Uttar Pradesh providing interest-free loans of up to ₹5,00,000 for project setup in the first phase, and up to ₹10,00,000 in the second phase, with 100% CGTMSE credit guarantee coverage.', 'Interest-free loan of up to ₹5 Lakh (Phase 1) and ₹10 Lakh (Phase 2) with full credit guarantee.', 'Online via UP MSME Portal / District Industries Center (DIC)', 'https://msme.up.gov.in',
        'ACTIVE', 'SOURCE_VERIFIED', 1, 'CERTIFIED_PUBLISHED',
        1, '["myscheme_mmyuva"]', '{"source": "OFFICIAL_UP_GOV"}', datetime('now'), datetime('now'),
        'ELIGIBILITY_READY', 'CITIZEN', 'WELFARE_SCHEME', 1,
        0, 0, 'myscheme_mmyuva',
        'OFFICIAL_VERIFIED', 'AUTHENTIC_OFFICIAL_METADATA', NULL, 'VERIFIED_ACTIVE'
    );

INSERT OR REPLACE INTO canonical_schemes (canonical_id, canonical_name, category, central_or_state, authority, jurisdiction, is_welfare_scheme, classification_type) VALUES ('myscheme_nfbsup', 'National Family Benefit Scheme - Uttar Pradesh (Rashtriya Parivarik Labh Yojana)', 'Social welfare & Empowerment', 'state', 'Social Welfare Department, Government of Uttar Pradesh', 'STATE', 1, 'WELFARE_SCHEME');
INSERT OR REPLACE INTO schemes (id, canonical_name, authority_id, category_id, scheme_level, programme_kind, status, is_active, current_version_number, popularity_score, applicant_type, beneficiary_type, audience_type, lifecycle_status) VALUES ('myscheme_nfbsup', 'National Family Benefit Scheme - Uttar Pradesh (Rashtriya Parivarik Labh Yojana)', 'auth_up_social_welfare_department', 'cat_social_welfare_and_empowerment', 'state', 'DIRECT_BENEFIT', 'ACTIVE', 1, 1, 90.0, 'CITIZEN', 'individual', 'INDIVIDUAL', 'ACTIVE');
INSERT OR REPLACE INTO scheme_versions (id, scheme_id, version_number, status, summary, description, application_url, source_url, verification_status, applicant_type, beneficiary_type, audience_type, semantic_review_status, currentness_status, completeness_status, allow_institutional) VALUES ('sv_myscheme_nfbsup_v1', 'myscheme_nfbsup', 1, 'ACTIVE', 'Lump-sum social safety net assistance by Government of Uttar Pradesh delivering ₹30,000 one-time financial aid via DBT to poor families upon the sudden death of the primary breadwinner aged 18 to 59 years.', 'Lump-sum social safety net assistance by Government of Uttar Pradesh delivering ₹30,000 one-time financial aid via DBT to poor families upon the sudden death of the primary breadwinner aged 18 to 59 years.', 'https://nfbs.upsdc.gov.in', 'https://nfbs.upsdc.gov.in', 'STATUTORY_VERIFIED', 'individual', 'individual', 'DIRECT_CITIZEN_BENEFIT', 'not_reviewed', 'unknown', 'incomplete', 0);
DELETE FROM eligibility_rules WHERE scheme_version_id = 'sv_myscheme_nfbsup_v1';
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_myscheme_nfbsup_1', 'sv_myscheme_nfbsup_v1', 'statutory', 'state', '==', '"Uttar Pradesh"', 1, 'STATUTORY_CRITERIA', 'Family must be permanent residents of Uttar Pradesh', 'state == ''Uttar Pradesh''', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_myscheme_nfbsup_2', 'sv_myscheme_nfbsup_v1', 'statutory', 'annual_income', '<=', '56460', 1, 'STATUTORY_CRITERIA', 'Annual family income must not exceed ₹46,080 (rural) or ₹56,460 (urban)', 'annual_income <= 56460', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
DELETE FROM benefits WHERE scheme_version_id = 'sv_myscheme_nfbsup_v1';
INSERT INTO benefits (id, scheme_version_id, benefit_type, amount_type, fixed_amount, min_amount, max_amount, percentage, frequency, description, verification_status, tranche_number, benefit_version) VALUES ('ben_myscheme_nfbsup_1', 'sv_myscheme_nfbsup_v1', 'CASH_TRANSFER', 'FIXED', 30000.0, NULL, NULL, NULL, 'ONE_TIME', 'One-time ex-gratia financial grant of ₹30,000', 'STATUTORY_VERIFIED', 1, '1.0.0');
DELETE FROM document_requirements WHERE scheme_version_id = 'sv_myscheme_nfbsup_v1';
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_nfbsup_1', 'sv_myscheme_nfbsup_v1', 'Death Certificate of Primary Breadwinner', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_nfbsup_2', 'sv_myscheme_nfbsup_v1', 'Age Proof of Deceased (showing age between 18 and 59 years)', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_nfbsup_3', 'sv_myscheme_nfbsup_v1', 'Income Certificate / BPL Certificate', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_nfbsup_4', 'sv_myscheme_nfbsup_v1', 'Aadhaar Card of Applicant', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_nfbsup_5', 'sv_myscheme_nfbsup_v1', 'Bank Passbook of Surviving Head of Family', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
DELETE FROM unverified_programmes_archive WHERE programme_id = 'myscheme_nfbsup';
INSERT OR REPLACE INTO programme_discovery (
        programme_id, canonical_name, aliases, authority, ministry, department,
        jurisdiction, state_or_ut, programme_type, category, beneficiary_type,
        description, benefit_summary, application_route, official_url,
        currentness, source_status, eligibility_available, governance_status,
        is_certified, source_records, lineage, created_at, updated_at,
        eligibility_status, applicability, classification_type, is_welfare_scheme,
        is_commercial, is_administrative_service, canonical_scheme_id,
        description_status, pipeline_status_text, provisional_summary, source_verification_status
    ) VALUES (
        'myscheme_nfbsup', 'National Family Benefit Scheme - Uttar Pradesh (Rashtriya Parivarik Labh Yojana)', '["National Family Benefit Scheme - Uttar Pradesh (Rashtriya Parivarik Labh Yojana)"]', 'Social Welfare Department, Government of Uttar Pradesh', 'Ministry of Social Welfare, Government of Uttar Pradesh', 'Social Welfare Department',
        'STATE', 'Uttar Pradesh', 'GRANT', 'Social welfare & Empowerment', 'individual',
        'Lump-sum social safety net assistance by Government of Uttar Pradesh delivering ₹30,000 one-time financial aid via DBT to poor families upon the sudden death of the primary breadwinner aged 18 to 59 years.', 'One-time lump sum grant of ₹30,000 transferred directly to the surviving head of the family.', 'Online via UP NFBS Portal (https://nfbs.upsdc.gov.in)', 'https://nfbs.upsdc.gov.in',
        'ACTIVE', 'SOURCE_VERIFIED', 1, 'CERTIFIED_PUBLISHED',
        1, '["myscheme_nfbsup"]', '{"source": "OFFICIAL_UP_GOV"}', datetime('now'), datetime('now'),
        'ELIGIBILITY_READY', 'CITIZEN', 'WELFARE_SCHEME', 1,
        0, 0, 'myscheme_nfbsup',
        'OFFICIAL_VERIFIED', 'AUTHENTIC_OFFICIAL_METADATA', NULL, 'VERIFIED_ACTIVE'
    );

INSERT OR REPLACE INTO canonical_schemes (canonical_id, canonical_name, category, central_or_state, authority, jurisdiction, is_welfare_scheme, classification_type) VALUES ('state_up_mukhyamantri_bal_seva_yojana', 'UP Mukhyamantri Bal Seva Yojana', 'Women and Child', 'state', 'Department of Women and Child Development, Government of Uttar Pradesh', 'STATE', 1, 'WELFARE_SCHEME');
INSERT OR REPLACE INTO schemes (id, canonical_name, authority_id, category_id, scheme_level, programme_kind, status, is_active, current_version_number, popularity_score, applicant_type, beneficiary_type, audience_type, lifecycle_status) VALUES ('state_up_mukhyamantri_bal_seva_yojana', 'UP Mukhyamantri Bal Seva Yojana', 'auth_up_child_protection_directorate', 'cat_women_and_child', 'state', 'DIRECT_BENEFIT', 'ACTIVE', 1, 1, 90.0, 'CITIZEN', 'individual', 'INDIVIDUAL', 'ACTIVE');
INSERT OR REPLACE INTO scheme_versions (id, scheme_id, version_number, status, summary, description, application_url, source_url, verification_status, applicant_type, beneficiary_type, audience_type, semantic_review_status, currentness_status, completeness_status, allow_institutional) VALUES ('sv_state_up_mukhyamantri_bal_seva_yojana_v1', 'state_up_mukhyamantri_bal_seva_yojana', 1, 'ACTIVE', 'Comprehensive child welfare initiative by Government of Uttar Pradesh providing ₹4,000 per month financial assistance for the care, maintenance, and education of orphaned children up to the age of 18 years.', 'Comprehensive child welfare initiative by Government of Uttar Pradesh providing ₹4,000 per month financial assistance for the care, maintenance, and education of orphaned children up to the age of 18 years.', 'https://mahilakalyan.up.nic.in', 'https://mahilakalyan.up.nic.in', 'STATUTORY_VERIFIED', 'individual', 'individual', 'DIRECT_CITIZEN_BENEFIT', 'not_reviewed', 'unknown', 'incomplete', 0);
DELETE FROM eligibility_rules WHERE scheme_version_id = 'sv_state_up_mukhyamantri_bal_seva_yojana_v1';
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_state_up_mukhyamantri_bal_seva_yojana_1', 'sv_state_up_mukhyamantri_bal_seva_yojana_v1', 'statutory', 'state', '==', '"Uttar Pradesh"', 1, 'STATUTORY_CRITERIA', 'Child must be a resident of Uttar Pradesh', 'state == ''Uttar Pradesh''', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_state_up_mukhyamantri_bal_seva_yojana_2', 'sv_state_up_mukhyamantri_bal_seva_yojana_v1', 'statutory', 'age', '<=', '18', 1, 'STATUTORY_CRITERIA', 'Child must be 18 years of age or younger', 'age <= 18', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
DELETE FROM benefits WHERE scheme_version_id = 'sv_state_up_mukhyamantri_bal_seva_yojana_v1';
INSERT INTO benefits (id, scheme_version_id, benefit_type, amount_type, fixed_amount, min_amount, max_amount, percentage, frequency, description, verification_status, tranche_number, benefit_version) VALUES ('ben_state_up_mukhyamantri_bal_seva_yojana_1', 'sv_state_up_mukhyamantri_bal_seva_yojana_v1', 'CASH_TRANSFER', 'FIXED', 4000.0, NULL, NULL, NULL, 'MONTHLY', 'Direct monthly financial allowance of ₹4,000 per child', 'STATUTORY_VERIFIED', 1, '1.0.0');
DELETE FROM document_requirements WHERE scheme_version_id = 'sv_state_up_mukhyamantri_bal_seva_yojana_v1';
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_state_up_mukhyamantri_bal_seva_yojana_1', 'sv_state_up_mukhyamantri_bal_seva_yojana_v1', 'Death Certificate of Parents', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_state_up_mukhyamantri_bal_seva_yojana_2', 'sv_state_up_mukhyamantri_bal_seva_yojana_v1', 'Age Proof / Birth Certificate of Child', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_state_up_mukhyamantri_bal_seva_yojana_3', 'sv_state_up_mukhyamantri_bal_seva_yojana_v1', 'Uttar Pradesh Residence Proof', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_state_up_mukhyamantri_bal_seva_yojana_4', 'sv_state_up_mukhyamantri_bal_seva_yojana_v1', 'School Enrollment Certificate', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_state_up_mukhyamantri_bal_seva_yojana_5', 'sv_state_up_mukhyamantri_bal_seva_yojana_v1', 'Guardian Bank Details', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
DELETE FROM unverified_programmes_archive WHERE programme_id = 'state_up_mukhyamantri_bal_seva_yojana';
INSERT OR REPLACE INTO programme_discovery (
        programme_id, canonical_name, aliases, authority, ministry, department,
        jurisdiction, state_or_ut, programme_type, category, beneficiary_type,
        description, benefit_summary, application_route, official_url,
        currentness, source_status, eligibility_available, governance_status,
        is_certified, source_records, lineage, created_at, updated_at,
        eligibility_status, applicability, classification_type, is_welfare_scheme,
        is_commercial, is_administrative_service, canonical_scheme_id,
        description_status, pipeline_status_text, provisional_summary, source_verification_status
    ) VALUES (
        'state_up_mukhyamantri_bal_seva_yojana', 'UP Mukhyamantri Bal Seva Yojana', '["UP Mukhyamantri Bal Seva Yojana"]', 'Department of Women and Child Development, Government of Uttar Pradesh', 'Ministry of Women Welfare, Government of Uttar Pradesh', 'Child Protection Directorate',
        'STATE', 'Uttar Pradesh', 'GRANT', 'Women and Child', 'individual',
        'Comprehensive child welfare initiative by Government of Uttar Pradesh providing ₹4,000 per month financial assistance for the care, maintenance, and education of orphaned children up to the age of 18 years.', '₹4,000 per month direct financial maintenance allowance until child turns 18.', 'District Probation Officer (DPO) / Child Welfare Committee (CWC) Uttar Pradesh', 'https://mahilakalyan.up.nic.in',
        'ACTIVE', 'SOURCE_VERIFIED', 1, 'CERTIFIED_PUBLISHED',
        1, '["state_up_mukhyamantri_bal_seva_yojana"]', '{"source": "OFFICIAL_UP_GOV"}', datetime('now'), datetime('now'),
        'ELIGIBILITY_READY', 'CITIZEN', 'WELFARE_SCHEME', 1,
        0, 0, 'state_up_mukhyamantri_bal_seva_yojana',
        'OFFICIAL_VERIFIED', 'AUTHENTIC_OFFICIAL_METADATA', NULL, 'VERIFIED_ACTIVE'
    );

INSERT OR REPLACE INTO canonical_schemes (canonical_id, canonical_name, category, central_or_state, authority, jurisdiction, is_welfare_scheme, classification_type) VALUES ('npi_nkmds', 'Nirmaan Kamgar Mrtyu Va Divyangta Sahayta Yojana (UPBOCW)', 'Social welfare & Empowerment', 'state', 'UP Building and Other Construction Workers Welfare Board', 'STATE', 1, 'WELFARE_SCHEME');
INSERT OR REPLACE INTO schemes (id, canonical_name, authority_id, category_id, scheme_level, programme_kind, status, is_active, current_version_number, popularity_score, applicant_type, beneficiary_type, audience_type, lifecycle_status) VALUES ('npi_nkmds', 'Nirmaan Kamgar Mrtyu Va Divyangta Sahayta Yojana (UPBOCW)', 'auth_up_upbocw_board', 'cat_social_welfare_and_empowerment', 'state', 'DIRECT_BENEFIT', 'ACTIVE', 1, 1, 90.0, 'CITIZEN', 'worker', 'INDIVIDUAL', 'ACTIVE');
INSERT OR REPLACE INTO scheme_versions (id, scheme_id, version_number, status, summary, description, application_url, source_url, verification_status, applicant_type, beneficiary_type, audience_type, semantic_review_status, currentness_status, completeness_status, allow_institutional) VALUES ('sv_npi_nkmds_v1', 'npi_nkmds', 1, 'ACTIVE', 'Social security welfare assistance for registered construction workers in Uttar Pradesh providing up to ₹5,00,000 for accidental death, ₹2,00,000 for normal death, and up to ₹3,00,000 for permanent disability.', 'Social security welfare assistance for registered construction workers in Uttar Pradesh providing up to ₹5,00,000 for accidental death, ₹2,00,000 for normal death, and up to ₹3,00,000 for permanent disability.', 'https://upbocw.in', 'https://upbocw.in', 'STATUTORY_VERIFIED', 'individual', 'worker', 'DIRECT_CITIZEN_BENEFIT', 'not_reviewed', 'unknown', 'incomplete', 0);
DELETE FROM eligibility_rules WHERE scheme_version_id = 'sv_npi_nkmds_v1';
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_npi_nkmds_1', 'sv_npi_nkmds_v1', 'statutory', 'state', '==', '"Uttar Pradesh"', 1, 'STATUTORY_CRITERIA', 'Worker must be a permanent resident of Uttar Pradesh', 'state == ''Uttar Pradesh''', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_npi_nkmds_2', 'sv_npi_nkmds_v1', 'statutory', 'is_registered_worker', '==', 'true', 1, 'STATUTORY_CRITERIA', 'Worker must be registered with UPBOCW Board', 'is_registered_worker == true', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
DELETE FROM benefits WHERE scheme_version_id = 'sv_npi_nkmds_v1';
INSERT INTO benefits (id, scheme_version_id, benefit_type, amount_type, fixed_amount, min_amount, max_amount, percentage, frequency, description, verification_status, tranche_number, benefit_version) VALUES ('ben_npi_nkmds_1', 'sv_npi_nkmds_v1', 'COMPENSATION', 'VARIABLE', NULL, 200000.0, 500000.0, NULL, 'ONE_TIME', 'Financial ex-gratia compensation of ₹2,00,000 to ₹5,00,000', 'STATUTORY_VERIFIED', 1, '1.0.0');
DELETE FROM document_requirements WHERE scheme_version_id = 'sv_npi_nkmds_v1';
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_nkmds_1', 'sv_npi_nkmds_v1', 'UPBOCW Shramik Registration Card', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_nkmds_2', 'sv_npi_nkmds_v1', 'Death Certificate / Permanent Disability Medical Certificate', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_nkmds_3', 'sv_npi_nkmds_v1', 'Accident FIR / Police Panchnama (if applicable)', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_nkmds_4', 'sv_npi_nkmds_v1', 'Aadhaar Card', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_nkmds_5', 'sv_npi_nkmds_v1', 'Nominee Bank Account Passbook', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
DELETE FROM unverified_programmes_archive WHERE programme_id = 'npi_nkmds';
INSERT OR REPLACE INTO programme_discovery (
        programme_id, canonical_name, aliases, authority, ministry, department,
        jurisdiction, state_or_ut, programme_type, category, beneficiary_type,
        description, benefit_summary, application_route, official_url,
        currentness, source_status, eligibility_available, governance_status,
        is_certified, source_records, lineage, created_at, updated_at,
        eligibility_status, applicability, classification_type, is_welfare_scheme,
        is_commercial, is_administrative_service, canonical_scheme_id,
        description_status, pipeline_status_text, provisional_summary, source_verification_status
    ) VALUES (
        'npi_nkmds', 'Nirmaan Kamgar Mrtyu Va Divyangta Sahayta Yojana (UPBOCW)', '["Nirmaan Kamgar Mrtyu Va Divyangta Sahayta Yojana (UPBOCW)"]', 'UP Building and Other Construction Workers Welfare Board', 'Labour Department, Government of Uttar Pradesh', 'UPBOCW Board',
        'STATE', 'Uttar Pradesh', 'INSURANCE', 'Social welfare & Empowerment', 'worker',
        'Social security welfare assistance for registered construction workers in Uttar Pradesh providing up to ₹5,00,000 for accidental death, ₹2,00,000 for normal death, and up to ₹3,00,000 for permanent disability.', 'Up to ₹5,00,000 compensation for registered construction worker families in case of death or disability.', 'Online via UPBOCW Portal (https://upbocw.in) / Labour Department Office', 'https://upbocw.in',
        'ACTIVE', 'SOURCE_VERIFIED', 1, 'CERTIFIED_PUBLISHED',
        1, '["npi_nkmds"]', '{"source": "OFFICIAL_UP_GOV"}', datetime('now'), datetime('now'),
        'ELIGIBILITY_READY', 'CITIZEN', 'WELFARE_SCHEME', 1,
        0, 0, 'npi_nkmds',
        'OFFICIAL_VERIFIED', 'AUTHENTIC_OFFICIAL_METADATA', NULL, 'VERIFIED_ACTIVE'
    );

INSERT OR REPLACE INTO canonical_schemes (canonical_id, canonical_name, category, central_or_state, authority, jurisdiction, is_welfare_scheme, classification_type) VALUES ('myscheme_mesy', 'Matritva, Shishu Evam Baalika Madad Yojana (UPBOCW)', 'Women and Child', 'state', 'UP Building and Other Construction Workers Welfare Board', 'STATE', 1, 'WELFARE_SCHEME');
INSERT OR REPLACE INTO schemes (id, canonical_name, authority_id, category_id, scheme_level, programme_kind, status, is_active, current_version_number, popularity_score, applicant_type, beneficiary_type, audience_type, lifecycle_status) VALUES ('myscheme_mesy', 'Matritva, Shishu Evam Baalika Madad Yojana (UPBOCW)', 'auth_up_upbocw_board', 'cat_women_and_child', 'state', 'DIRECT_BENEFIT', 'ACTIVE', 1, 1, 90.0, 'CITIZEN', 'worker', 'INDIVIDUAL', 'ACTIVE');
INSERT OR REPLACE INTO scheme_versions (id, scheme_id, version_number, status, summary, description, application_url, source_url, verification_status, applicant_type, beneficiary_type, audience_type, semantic_review_status, currentness_status, completeness_status, allow_institutional) VALUES ('sv_myscheme_mesy_v1', 'myscheme_mesy', 1, 'ACTIVE', 'Maternity and child welfare grant for registered female construction workers in Uttar Pradesh providing 3 months minimum wage equivalent for maternity leave plus ₹20,000 on birth of male child and ₹25,000 on birth of female child.', 'Maternity and child welfare grant for registered female construction workers in Uttar Pradesh providing 3 months minimum wage equivalent for maternity leave plus ₹20,000 on birth of male child and ₹25,000 on birth of female child.', 'https://upbocw.in', 'https://upbocw.in', 'STATUTORY_VERIFIED', 'individual', 'worker', 'DIRECT_CITIZEN_BENEFIT', 'not_reviewed', 'unknown', 'incomplete', 0);
DELETE FROM eligibility_rules WHERE scheme_version_id = 'sv_myscheme_mesy_v1';
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_myscheme_mesy_1', 'sv_myscheme_mesy_v1', 'statutory', 'state', '==', '"Uttar Pradesh"', 1, 'STATUTORY_CRITERIA', 'Worker must be a resident of Uttar Pradesh', 'state == ''Uttar Pradesh''', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_myscheme_mesy_2', 'sv_myscheme_mesy_v1', 'statutory', 'is_registered_worker', '==', 'true', 1, 'STATUTORY_CRITERIA', 'Worker must be actively registered with UPBOCW Board', 'is_registered_worker == true', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
DELETE FROM benefits WHERE scheme_version_id = 'sv_myscheme_mesy_v1';
INSERT INTO benefits (id, scheme_version_id, benefit_type, amount_type, fixed_amount, min_amount, max_amount, percentage, frequency, description, verification_status, tranche_number, benefit_version) VALUES ('ben_myscheme_mesy_1', 'sv_myscheme_mesy_v1', 'CASH_TRANSFER', 'VARIABLE', 25000.0, 20000.0, 25000.0, NULL, 'ONE_TIME', 'Maternity allowance and newborn welfare grant', 'STATUTORY_VERIFIED', 1, '1.0.0');
DELETE FROM document_requirements WHERE scheme_version_id = 'sv_myscheme_mesy_v1';
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_mesy_1', 'sv_myscheme_mesy_v1', 'UPBOCW Labour Card', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_mesy_2', 'sv_myscheme_mesy_v1', 'Child Birth Certificate / Hospital Discharge Slip', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_mesy_3', 'sv_myscheme_mesy_v1', 'Aadhaar Card of Mother', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_mesy_4', 'sv_myscheme_mesy_v1', 'Bank Account Details', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
DELETE FROM unverified_programmes_archive WHERE programme_id = 'myscheme_mesy';
INSERT OR REPLACE INTO programme_discovery (
        programme_id, canonical_name, aliases, authority, ministry, department,
        jurisdiction, state_or_ut, programme_type, category, beneficiary_type,
        description, benefit_summary, application_route, official_url,
        currentness, source_status, eligibility_available, governance_status,
        is_certified, source_records, lineage, created_at, updated_at,
        eligibility_status, applicability, classification_type, is_welfare_scheme,
        is_commercial, is_administrative_service, canonical_scheme_id,
        description_status, pipeline_status_text, provisional_summary, source_verification_status
    ) VALUES (
        'myscheme_mesy', 'Matritva, Shishu Evam Baalika Madad Yojana (UPBOCW)', '["Matritva, Shishu Evam Baalika Madad Yojana (UPBOCW)"]', 'UP Building and Other Construction Workers Welfare Board', 'Labour Department, Government of Uttar Pradesh', 'UPBOCW Board',
        'STATE', 'Uttar Pradesh', 'GRANT', 'Women and Child', 'worker',
        'Maternity and child welfare grant for registered female construction workers in Uttar Pradesh providing 3 months minimum wage equivalent for maternity leave plus ₹20,000 on birth of male child and ₹25,000 on birth of female child.', 'Maternity benefit plus ₹25,000 fixed grant for girl child or ₹20,000 for male child.', 'Online via UPBOCW Portal (https://upbocw.in)', 'https://upbocw.in',
        'ACTIVE', 'SOURCE_VERIFIED', 1, 'CERTIFIED_PUBLISHED',
        1, '["myscheme_mesy"]', '{"source": "OFFICIAL_UP_GOV"}', datetime('now'), datetime('now'),
        'ELIGIBILITY_READY', 'CITIZEN', 'WELFARE_SCHEME', 1,
        0, 0, 'myscheme_mesy',
        'OFFICIAL_VERIFIED', 'AUTHENTIC_OFFICIAL_METADATA', NULL, 'VERIFIED_ACTIVE'
    );

INSERT OR REPLACE INTO canonical_schemes (canonical_id, canonical_name, category, central_or_state, authority, jurisdiction, is_welfare_scheme, classification_type) VALUES ('myscheme_aavy', 'Atal Awasiya Vidyalaya Yojana', 'Education & Learning', 'state', 'Labour Department, Government of Uttar Pradesh', 'STATE', 1, 'WELFARE_SCHEME');
INSERT OR REPLACE INTO schemes (id, canonical_name, authority_id, category_id, scheme_level, programme_kind, status, is_active, current_version_number, popularity_score, applicant_type, beneficiary_type, audience_type, lifecycle_status) VALUES ('myscheme_aavy', 'Atal Awasiya Vidyalaya Yojana', 'auth_up_upbocw_&_atal_awasiya_vidyalay', 'cat_education_and_learning', 'state', 'DIRECT_BENEFIT', 'ACTIVE', 1, 1, 90.0, 'CITIZEN', 'student', 'INDIVIDUAL', 'ACTIVE');
INSERT OR REPLACE INTO scheme_versions (id, scheme_id, version_number, status, summary, description, application_url, source_url, verification_status, applicant_type, beneficiary_type, audience_type, semantic_review_status, currentness_status, completeness_status, allow_institutional) VALUES ('sv_myscheme_aavy_v1', 'myscheme_aavy', 1, 'ACTIVE', 'State-of-the-art modern residential schooling scheme by Government of Uttar Pradesh operating across all 18 administrative divisions to deliver 100% free CBSE curriculum education (Class 6 to 12), food, lodging, and uniforms for children of registered construction workers and Covid-orphaned youth.', 'State-of-the-art modern residential schooling scheme by Government of Uttar Pradesh operating across all 18 administrative divisions to deliver 100% free CBSE curriculum education (Class 6 to 12), food, lodging, and uniforms for children of registered construction workers and Covid-orphaned youth.', 'https://upbocw.in', 'https://upbocw.in', 'STATUTORY_VERIFIED', 'individual', 'student', 'DIRECT_CITIZEN_BENEFIT', 'not_reviewed', 'unknown', 'incomplete', 0);
DELETE FROM eligibility_rules WHERE scheme_version_id = 'sv_myscheme_aavy_v1';
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_myscheme_aavy_1', 'sv_myscheme_aavy_v1', 'statutory', 'state', '==', '"Uttar Pradesh"', 1, 'STATUTORY_CRITERIA', 'Child must be a resident of Uttar Pradesh', 'state == ''Uttar Pradesh''', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_myscheme_aavy_2', 'sv_myscheme_aavy_v1', 'statutory', 'age', '>=', '10', 1, 'STATUTORY_CRITERIA', 'Child must be between 10 and 13 years old for Class 6 admission', 'age >= 10 and age <= 13', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_myscheme_aavy_3', 'sv_myscheme_aavy_v1', 'statutory', 'age', '<=', '13', 1, 'STATUTORY_CRITERIA', 'Child must be between 10 and 13 years old for Class 6 admission', 'age <= 13', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
DELETE FROM benefits WHERE scheme_version_id = 'sv_myscheme_aavy_v1';
INSERT INTO benefits (id, scheme_version_id, benefit_type, amount_type, fixed_amount, min_amount, max_amount, percentage, frequency, description, verification_status, tranche_number, benefit_version) VALUES ('ben_myscheme_aavy_1', 'sv_myscheme_aavy_v1', 'IN_KIND', 'FIXED', NULL, NULL, NULL, NULL, 'ANNUAL', 'Completely free residential schooling, hostel, food, books, and uniforms', 'STATUTORY_VERIFIED', 1, '1.0.0');
DELETE FROM document_requirements WHERE scheme_version_id = 'sv_myscheme_aavy_v1';
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_aavy_1', 'sv_myscheme_aavy_v1', 'UPBOCW Shramik Card (3+ years membership) or Orphan Certificate', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_aavy_2', 'sv_myscheme_aavy_v1', 'Class 5 Passing Marksheet', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_aavy_3', 'sv_myscheme_aavy_v1', 'Age / Birth Certificate of Child', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_aavy_4', 'sv_myscheme_aavy_v1', 'Aadhaar Card', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
DELETE FROM unverified_programmes_archive WHERE programme_id = 'myscheme_aavy';
INSERT OR REPLACE INTO programme_discovery (
        programme_id, canonical_name, aliases, authority, ministry, department,
        jurisdiction, state_or_ut, programme_type, category, beneficiary_type,
        description, benefit_summary, application_route, official_url,
        currentness, source_status, eligibility_available, governance_status,
        is_certified, source_records, lineage, created_at, updated_at,
        eligibility_status, applicability, classification_type, is_welfare_scheme,
        is_commercial, is_administrative_service, canonical_scheme_id,
        description_status, pipeline_status_text, provisional_summary, source_verification_status
    ) VALUES (
        'myscheme_aavy', 'Atal Awasiya Vidyalaya Yojana', '["Atal Awasiya Vidyalaya Yojana"]', 'Labour Department, Government of Uttar Pradesh', 'Labour Department, Government of Uttar Pradesh', 'UPBOCW & Atal Awasiya Vidyalaya Samiti',
        'STATE', 'Uttar Pradesh', 'SCHOLARSHIP', 'Education & Learning', 'student',
        'State-of-the-art modern residential schooling scheme by Government of Uttar Pradesh operating across all 18 administrative divisions to deliver 100% free CBSE curriculum education (Class 6 to 12), food, lodging, and uniforms for children of registered construction workers and Covid-orphaned youth.', '100% free high-quality CBSE residential schooling, accommodation, boarding, uniform, and books.', 'Entrance examination application via District Labour Office / UPBOCW Portal', 'https://upbocw.in',
        'ACTIVE', 'SOURCE_VERIFIED', 1, 'CERTIFIED_PUBLISHED',
        1, '["myscheme_aavy"]', '{"source": "OFFICIAL_UP_GOV"}', datetime('now'), datetime('now'),
        'ELIGIBILITY_READY', 'CITIZEN', 'WELFARE_SCHEME', 1,
        0, 0, 'myscheme_aavy',
        'OFFICIAL_VERIFIED', 'AUTHENTIC_OFFICIAL_METADATA', NULL, 'VERIFIED_ACTIVE'
    );

INSERT OR REPLACE INTO canonical_schemes (canonical_id, canonical_name, category, central_or_state, authority, jurisdiction, is_welfare_scheme, classification_type) VALUES ('myscheme_msgsy', 'Mukhyamantri Swadeshi Gau Samvardhan Yojana', 'Agriculture, Rural & Environment', 'state', 'Animal Husbandry and Dairy Development Department, Government of Uttar Pradesh', 'STATE', 1, 'WELFARE_SCHEME');
INSERT OR REPLACE INTO schemes (id, canonical_name, authority_id, category_id, scheme_level, programme_kind, status, is_active, current_version_number, popularity_score, applicant_type, beneficiary_type, audience_type, lifecycle_status) VALUES ('myscheme_msgsy', 'Mukhyamantri Swadeshi Gau Samvardhan Yojana', 'auth_up_dairy_development_directorate', 'cat_agriculture,_rural_and_environme', 'state', 'DIRECT_BENEFIT', 'ACTIVE', 1, 1, 90.0, 'CITIZEN', 'farmer', 'INDIVIDUAL', 'ACTIVE');
INSERT OR REPLACE INTO scheme_versions (id, scheme_id, version_number, status, summary, description, application_url, source_url, verification_status, applicant_type, beneficiary_type, audience_type, semantic_review_status, currentness_status, completeness_status, allow_institutional) VALUES ('sv_myscheme_msgsy_v1', 'myscheme_msgsy', 1, 'ACTIVE', 'Indigenous dairy cattle promotion scheme in Uttar Pradesh providing up to ₹40,000 (50% subsidy) per cow to farmers for the purchase and rearing of indigenous cow breeds (Gir, Sahiwal, Tharparkar, Gangatiri) to boost dairy income.', 'Indigenous dairy cattle promotion scheme in Uttar Pradesh providing up to ₹40,000 (50% subsidy) per cow to farmers for the purchase and rearing of indigenous cow breeds (Gir, Sahiwal, Tharparkar, Gangatiri) to boost dairy income.', 'https://animalhusbandry.up.gov.in', 'https://animalhusbandry.up.gov.in', 'STATUTORY_VERIFIED', 'individual', 'farmer', 'DIRECT_CITIZEN_BENEFIT', 'not_reviewed', 'unknown', 'incomplete', 0);
DELETE FROM eligibility_rules WHERE scheme_version_id = 'sv_myscheme_msgsy_v1';
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_myscheme_msgsy_1', 'sv_myscheme_msgsy_v1', 'statutory', 'state', '==', '"Uttar Pradesh"', 1, 'STATUTORY_CRITERIA', 'Farmer must be a permanent resident of Uttar Pradesh', 'state == ''Uttar Pradesh''', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_myscheme_msgsy_2', 'sv_myscheme_msgsy_v1', 'statutory', 'occupation', '==', '"farmer"', 1, 'STATUTORY_CRITERIA', 'Applicant must be an agricultural or dairy farmer', 'occupation == ''farmer''', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
DELETE FROM benefits WHERE scheme_version_id = 'sv_myscheme_msgsy_v1';
INSERT INTO benefits (id, scheme_version_id, benefit_type, amount_type, fixed_amount, min_amount, max_amount, percentage, frequency, description, verification_status, tranche_number, benefit_version) VALUES ('ben_myscheme_msgsy_1', 'sv_myscheme_msgsy_v1', 'SUBSIDY', 'VARIABLE', 40000.0, 20000.0, 40000.0, NULL, 'ONE_TIME', 'Capital subsidy of up to ₹40,000 per cow', 'STATUTORY_VERIFIED', 1, '1.0.0');
DELETE FROM document_requirements WHERE scheme_version_id = 'sv_myscheme_msgsy_v1';
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_msgsy_1', 'sv_myscheme_msgsy_v1', 'Aadhaar Card', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_msgsy_2', 'sv_myscheme_msgsy_v1', 'Uttar Pradesh Domicile Certificate', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_msgsy_3', 'sv_myscheme_msgsy_v1', 'Landholding / Cattle Shed Verification Proof', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_msgsy_4', 'sv_myscheme_msgsy_v1', 'Bank Account Details', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_msgsy_5', 'sv_myscheme_msgsy_v1', 'Animal Health & Breed Certificate', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
DELETE FROM unverified_programmes_archive WHERE programme_id = 'myscheme_msgsy';
INSERT OR REPLACE INTO programme_discovery (
        programme_id, canonical_name, aliases, authority, ministry, department,
        jurisdiction, state_or_ut, programme_type, category, beneficiary_type,
        description, benefit_summary, application_route, official_url,
        currentness, source_status, eligibility_available, governance_status,
        is_certified, source_records, lineage, created_at, updated_at,
        eligibility_status, applicability, classification_type, is_welfare_scheme,
        is_commercial, is_administrative_service, canonical_scheme_id,
        description_status, pipeline_status_text, provisional_summary, source_verification_status
    ) VALUES (
        'myscheme_msgsy', 'Mukhyamantri Swadeshi Gau Samvardhan Yojana', '["Mukhyamantri Swadeshi Gau Samvardhan Yojana"]', 'Animal Husbandry and Dairy Development Department, Government of Uttar Pradesh', 'Department of Animal Husbandry, Government of Uttar Pradesh', 'Dairy Development Directorate',
        'STATE', 'Uttar Pradesh', 'SUBSIDY', 'Agriculture, Rural & Environment', 'farmer',
        'Indigenous dairy cattle promotion scheme in Uttar Pradesh providing up to ₹40,000 (50% subsidy) per cow to farmers for the purchase and rearing of indigenous cow breeds (Gir, Sahiwal, Tharparkar, Gangatiri) to boost dairy income.', 'Up to ₹40,000 (50% subsidy) per indigenous cow for purchase, cattle insurance, and transit.', 'Online via UP Animal Husbandry Portal / Chief Veterinary Officer (CVO) Office', 'https://animalhusbandry.up.gov.in',
        'ACTIVE', 'SOURCE_VERIFIED', 1, 'CERTIFIED_PUBLISHED',
        1, '["myscheme_msgsy"]', '{"source": "OFFICIAL_UP_GOV"}', datetime('now'), datetime('now'),
        'ELIGIBILITY_READY', 'CITIZEN', 'WELFARE_SCHEME', 1,
        0, 0, 'myscheme_msgsy',
        'OFFICIAL_VERIFIED', 'AUTHENTIC_OFFICIAL_METADATA', NULL, 'VERIFIED_ACTIVE'
    );

INSERT OR REPLACE INTO canonical_schemes (canonical_id, canonical_name, category, central_or_state, authority, jurisdiction, is_welfare_scheme, classification_type) VALUES ('npi_gpmsup', 'General Pre-Matric Scholarship - Uttar Pradesh', 'Education & Learning', 'state', 'Social Welfare Department, Government of Uttar Pradesh', 'STATE', 1, 'WELFARE_SCHEME');
INSERT OR REPLACE INTO schemes (id, canonical_name, authority_id, category_id, scheme_level, programme_kind, status, is_active, current_version_number, popularity_score, applicant_type, beneficiary_type, audience_type, lifecycle_status) VALUES ('npi_gpmsup', 'General Pre-Matric Scholarship - Uttar Pradesh', 'auth_up_scholarship_directorate', 'cat_education_and_learning', 'state', 'DIRECT_BENEFIT', 'ACTIVE', 1, 1, 90.0, 'CITIZEN', 'student', 'INDIVIDUAL', 'ACTIVE');
INSERT OR REPLACE INTO scheme_versions (id, scheme_id, version_number, status, summary, description, application_url, source_url, verification_status, applicant_type, beneficiary_type, audience_type, semantic_review_status, currentness_status, completeness_status, allow_institutional) VALUES ('sv_npi_gpmsup_v1', 'npi_gpmsup', 1, 'ACTIVE', 'Pre-matric educational scholarship for Class 9 and 10 students belonging to General category families in Uttar Pradesh whose annual family income is below ₹2,00,000.', 'Pre-matric educational scholarship for Class 9 and 10 students belonging to General category families in Uttar Pradesh whose annual family income is below ₹2,00,000.', 'https://scholarship.up.gov.in', 'https://scholarship.up.gov.in', 'STATUTORY_VERIFIED', 'individual', 'student', 'DIRECT_CITIZEN_BENEFIT', 'not_reviewed', 'unknown', 'incomplete', 0);
DELETE FROM eligibility_rules WHERE scheme_version_id = 'sv_npi_gpmsup_v1';
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_npi_gpmsup_1', 'sv_npi_gpmsup_v1', 'statutory', 'state', '==', '"Uttar Pradesh"', 1, 'STATUTORY_CRITERIA', 'Student must be a resident of Uttar Pradesh', 'state == ''Uttar Pradesh''', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_npi_gpmsup_2', 'sv_npi_gpmsup_v1', 'statutory', 'is_student', '==', 'true', 1, 'STATUTORY_CRITERIA', 'Student must be enrolled in Class 9 or 10', 'is_student == true', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_npi_gpmsup_3', 'sv_npi_gpmsup_v1', 'statutory', 'annual_income', '<=', '200000', 1, 'STATUTORY_CRITERIA', 'Annual family income must not exceed ₹2,00,000', 'annual_income <= 200000', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
DELETE FROM benefits WHERE scheme_version_id = 'sv_npi_gpmsup_v1';
INSERT INTO benefits (id, scheme_version_id, benefit_type, amount_type, fixed_amount, min_amount, max_amount, percentage, frequency, description, verification_status, tranche_number, benefit_version) VALUES ('ben_npi_gpmsup_1', 'sv_npi_gpmsup_v1', 'SCHOLARSHIP', 'VARIABLE', 3000.0, 1000.0, 3500.0, NULL, 'ANNUAL', 'Annual school fee and book allowance', 'STATUTORY_VERIFIED', 1, '1.0.0');
DELETE FROM document_requirements WHERE scheme_version_id = 'sv_npi_gpmsup_v1';
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_gpmsup_1', 'sv_npi_gpmsup_v1', 'School Admission / ID Card', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_gpmsup_2', 'sv_npi_gpmsup_v1', 'Class 8 Passing Marksheet', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_gpmsup_3', 'sv_npi_gpmsup_v1', 'Family Income Certificate', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_gpmsup_4', 'sv_npi_gpmsup_v1', 'Aadhaar Card', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_gpmsup_5', 'sv_npi_gpmsup_v1', 'Bank Account Details', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
DELETE FROM unverified_programmes_archive WHERE programme_id = 'npi_gpmsup';
INSERT OR REPLACE INTO programme_discovery (
        programme_id, canonical_name, aliases, authority, ministry, department,
        jurisdiction, state_or_ut, programme_type, category, beneficiary_type,
        description, benefit_summary, application_route, official_url,
        currentness, source_status, eligibility_available, governance_status,
        is_certified, source_records, lineage, created_at, updated_at,
        eligibility_status, applicability, classification_type, is_welfare_scheme,
        is_commercial, is_administrative_service, canonical_scheme_id,
        description_status, pipeline_status_text, provisional_summary, source_verification_status
    ) VALUES (
        'npi_gpmsup', 'General Pre-Matric Scholarship - Uttar Pradesh', '["General Pre-Matric Scholarship - Uttar Pradesh"]', 'Social Welfare Department, Government of Uttar Pradesh', 'Ministry of Social Welfare, Government of Uttar Pradesh', 'Scholarship Directorate',
        'STATE', 'Uttar Pradesh', 'SCHOLARSHIP', 'Education & Learning', 'student',
        'Pre-matric educational scholarship for Class 9 and 10 students belonging to General category families in Uttar Pradesh whose annual family income is below ₹2,00,000.', 'Annual academic scholarship and school maintenance allowance transferred via DBT.', 'Online via UP Scholarship Portal (https://scholarship.up.gov.in)', 'https://scholarship.up.gov.in',
        'ACTIVE', 'SOURCE_VERIFIED', 1, 'CERTIFIED_PUBLISHED',
        1, '["npi_gpmsup"]', '{"source": "OFFICIAL_UP_GOV"}', datetime('now'), datetime('now'),
        'ELIGIBILITY_READY', 'CITIZEN', 'WELFARE_SCHEME', 1,
        0, 0, 'npi_gpmsup',
        'OFFICIAL_VERIFIED', 'AUTHENTIC_OFFICIAL_METADATA', NULL, 'VERIFIED_ACTIVE'
    );

INSERT OR REPLACE INTO canonical_schemes (canonical_id, canonical_name, category, central_or_state, authority, jurisdiction, is_welfare_scheme, classification_type) VALUES ('npi_obcpms', 'OBC Pre-Matric Scholarship - Uttar Pradesh', 'Education & Learning', 'state', 'Backward Classes Welfare Department, Government of Uttar Pradesh', 'STATE', 1, 'WELFARE_SCHEME');
INSERT OR REPLACE INTO schemes (id, canonical_name, authority_id, category_id, scheme_level, programme_kind, status, is_active, current_version_number, popularity_score, applicant_type, beneficiary_type, audience_type, lifecycle_status) VALUES ('npi_obcpms', 'OBC Pre-Matric Scholarship - Uttar Pradesh', 'auth_up_scholarship_directorate', 'cat_education_and_learning', 'state', 'DIRECT_BENEFIT', 'ACTIVE', 1, 1, 90.0, 'CITIZEN', 'student', 'INDIVIDUAL', 'ACTIVE');
INSERT OR REPLACE INTO scheme_versions (id, scheme_id, version_number, status, summary, description, application_url, source_url, verification_status, applicant_type, beneficiary_type, audience_type, semantic_review_status, currentness_status, completeness_status, allow_institutional) VALUES ('sv_npi_obcpms_v1', 'npi_obcpms', 1, 'ACTIVE', 'Pre-matric scholarship scheme for Class 9 and 10 students belonging to Other Backward Classes (OBC) in Uttar Pradesh with family income within ₹2,00,000.', 'Pre-matric scholarship scheme for Class 9 and 10 students belonging to Other Backward Classes (OBC) in Uttar Pradesh with family income within ₹2,00,000.', 'https://scholarship.up.gov.in', 'https://scholarship.up.gov.in', 'STATUTORY_VERIFIED', 'individual', 'student', 'DIRECT_CITIZEN_BENEFIT', 'not_reviewed', 'unknown', 'incomplete', 0);
DELETE FROM eligibility_rules WHERE scheme_version_id = 'sv_npi_obcpms_v1';
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_npi_obcpms_1', 'sv_npi_obcpms_v1', 'statutory', 'state', '==', '"Uttar Pradesh"', 1, 'STATUTORY_CRITERIA', 'Student must be a resident of Uttar Pradesh', 'state == ''Uttar Pradesh''', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_npi_obcpms_2', 'sv_npi_obcpms_v1', 'statutory', 'is_student', '==', 'true', 1, 'STATUTORY_CRITERIA', 'Student must be actively studying in Class 9 or 10', 'is_student == true', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_npi_obcpms_3', 'sv_npi_obcpms_v1', 'statutory', 'annual_income', '<=', '200000', 1, 'STATUTORY_CRITERIA', 'Annual family income must not exceed ₹2,00,000', 'annual_income <= 200000', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
DELETE FROM benefits WHERE scheme_version_id = 'sv_npi_obcpms_v1';
INSERT INTO benefits (id, scheme_version_id, benefit_type, amount_type, fixed_amount, min_amount, max_amount, percentage, frequency, description, verification_status, tranche_number, benefit_version) VALUES ('ben_npi_obcpms_1', 'sv_npi_obcpms_v1', 'SCHOLARSHIP', 'VARIABLE', 3000.0, 1000.0, 3500.0, NULL, 'ANNUAL', 'Annual OBC school fee and scholarship allowance', 'STATUTORY_VERIFIED', 1, '1.0.0');
DELETE FROM document_requirements WHERE scheme_version_id = 'sv_npi_obcpms_v1';
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_obcpms_1', 'sv_npi_obcpms_v1', 'OBC Caste Certificate', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_obcpms_2', 'sv_npi_obcpms_v1', 'School Admission Proof', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_obcpms_3', 'sv_npi_obcpms_v1', 'Class 8 Marksheet', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_obcpms_4', 'sv_npi_obcpms_v1', 'Income Certificate', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_obcpms_5', 'sv_npi_obcpms_v1', 'Aadhaar Card', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_obcpms_6', 'sv_npi_obcpms_v1', 'Bank Passbook', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
DELETE FROM unverified_programmes_archive WHERE programme_id = 'npi_obcpms';
INSERT OR REPLACE INTO programme_discovery (
        programme_id, canonical_name, aliases, authority, ministry, department,
        jurisdiction, state_or_ut, programme_type, category, beneficiary_type,
        description, benefit_summary, application_route, official_url,
        currentness, source_status, eligibility_available, governance_status,
        is_certified, source_records, lineage, created_at, updated_at,
        eligibility_status, applicability, classification_type, is_welfare_scheme,
        is_commercial, is_administrative_service, canonical_scheme_id,
        description_status, pipeline_status_text, provisional_summary, source_verification_status
    ) VALUES (
        'npi_obcpms', 'OBC Pre-Matric Scholarship - Uttar Pradesh', '["OBC Pre-Matric Scholarship - Uttar Pradesh"]', 'Backward Classes Welfare Department, Government of Uttar Pradesh', 'Backward Classes Welfare Department, Government of Uttar Pradesh', 'Scholarship Directorate',
        'STATE', 'Uttar Pradesh', 'SCHOLARSHIP', 'Education & Learning', 'student',
        'Pre-matric scholarship scheme for Class 9 and 10 students belonging to Other Backward Classes (OBC) in Uttar Pradesh with family income within ₹2,00,000.', 'Annual government scholarship and maintenance support for OBC school students.', 'Online via UP Scholarship Portal (https://scholarship.up.gov.in)', 'https://scholarship.up.gov.in',
        'ACTIVE', 'SOURCE_VERIFIED', 1, 'CERTIFIED_PUBLISHED',
        1, '["npi_obcpms"]', '{"source": "OFFICIAL_UP_GOV"}', datetime('now'), datetime('now'),
        'ELIGIBILITY_READY', 'CITIZEN', 'WELFARE_SCHEME', 1,
        0, 0, 'npi_obcpms',
        'OFFICIAL_VERIFIED', 'AUTHENTIC_OFFICIAL_METADATA', NULL, 'VERIFIED_ACTIVE'
    );

INSERT OR REPLACE INTO canonical_schemes (canonical_id, canonical_name, category, central_or_state, authority, jurisdiction, is_welfare_scheme, classification_type) VALUES ('npi_pmcup', 'SC/ST Pre-Matric Scholarship - Uttar Pradesh', 'Education & Learning', 'state', 'Social Welfare Department, Government of Uttar Pradesh', 'STATE', 1, 'WELFARE_SCHEME');
INSERT OR REPLACE INTO schemes (id, canonical_name, authority_id, category_id, scheme_level, programme_kind, status, is_active, current_version_number, popularity_score, applicant_type, beneficiary_type, audience_type, lifecycle_status) VALUES ('npi_pmcup', 'SC/ST Pre-Matric Scholarship - Uttar Pradesh', 'auth_up_scholarship_directorate', 'cat_education_and_learning', 'state', 'DIRECT_BENEFIT', 'ACTIVE', 1, 1, 90.0, 'CITIZEN', 'student', 'INDIVIDUAL', 'ACTIVE');
INSERT OR REPLACE INTO scheme_versions (id, scheme_id, version_number, status, summary, description, application_url, source_url, verification_status, applicant_type, beneficiary_type, audience_type, semantic_review_status, currentness_status, completeness_status, allow_institutional) VALUES ('sv_npi_pmcup_v1', 'npi_pmcup', 1, 'ACTIVE', 'Pre-matric educational scholarship scheme for Class 9 and 10 students from Scheduled Caste and Scheduled Tribe communities in Uttar Pradesh whose family income is up to ₹2,50,000.', 'Pre-matric educational scholarship scheme for Class 9 and 10 students from Scheduled Caste and Scheduled Tribe communities in Uttar Pradesh whose family income is up to ₹2,50,000.', 'https://scholarship.up.gov.in', 'https://scholarship.up.gov.in', 'STATUTORY_VERIFIED', 'individual', 'student', 'DIRECT_CITIZEN_BENEFIT', 'not_reviewed', 'unknown', 'incomplete', 0);
DELETE FROM eligibility_rules WHERE scheme_version_id = 'sv_npi_pmcup_v1';
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_npi_pmcup_1', 'sv_npi_pmcup_v1', 'statutory', 'state', '==', '"Uttar Pradesh"', 1, 'STATUTORY_CRITERIA', 'Student must be a resident of Uttar Pradesh', 'state == ''Uttar Pradesh''', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_npi_pmcup_2', 'sv_npi_pmcup_v1', 'statutory', 'is_student', '==', 'true', 1, 'STATUTORY_CRITERIA', 'Student must be enrolled in Class 9 or 10', 'is_student == true', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_npi_pmcup_3', 'sv_npi_pmcup_v1', 'statutory', 'annual_income', '<=', '250000', 1, 'STATUTORY_CRITERIA', 'Annual family income must not exceed ₹2,50,000', 'annual_income <= 250000', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
DELETE FROM benefits WHERE scheme_version_id = 'sv_npi_pmcup_v1';
INSERT INTO benefits (id, scheme_version_id, benefit_type, amount_type, fixed_amount, min_amount, max_amount, percentage, frequency, description, verification_status, tranche_number, benefit_version) VALUES ('ben_npi_pmcup_1', 'sv_npi_pmcup_v1', 'SCHOLARSHIP', 'VARIABLE', 3500.0, 1500.0, 4000.0, NULL, 'ANNUAL', 'Annual educational grant and textbook allowance', 'STATUTORY_VERIFIED', 1, '1.0.0');
DELETE FROM document_requirements WHERE scheme_version_id = 'sv_npi_pmcup_v1';
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_pmcup_1', 'sv_npi_pmcup_v1', 'SC/ST Caste Certificate', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_pmcup_2', 'sv_npi_pmcup_v1', 'School Admission Receipt', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_pmcup_3', 'sv_npi_pmcup_v1', 'Class 8 Marksheet', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_pmcup_4', 'sv_npi_pmcup_v1', 'Income Certificate', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_pmcup_5', 'sv_npi_pmcup_v1', 'Aadhaar Card', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_pmcup_6', 'sv_npi_pmcup_v1', 'Bank Passbook', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
DELETE FROM unverified_programmes_archive WHERE programme_id = 'npi_pmcup';
INSERT OR REPLACE INTO programme_discovery (
        programme_id, canonical_name, aliases, authority, ministry, department,
        jurisdiction, state_or_ut, programme_type, category, beneficiary_type,
        description, benefit_summary, application_route, official_url,
        currentness, source_status, eligibility_available, governance_status,
        is_certified, source_records, lineage, created_at, updated_at,
        eligibility_status, applicability, classification_type, is_welfare_scheme,
        is_commercial, is_administrative_service, canonical_scheme_id,
        description_status, pipeline_status_text, provisional_summary, source_verification_status
    ) VALUES (
        'npi_pmcup', 'SC/ST Pre-Matric Scholarship - Uttar Pradesh', '["SC/ST Pre-Matric Scholarship - Uttar Pradesh"]', 'Social Welfare Department, Government of Uttar Pradesh', 'Ministry of Social Welfare, Government of Uttar Pradesh', 'Scholarship Directorate',
        'STATE', 'Uttar Pradesh', 'SCHOLARSHIP', 'Education & Learning', 'student',
        'Pre-matric educational scholarship scheme for Class 9 and 10 students from Scheduled Caste and Scheduled Tribe communities in Uttar Pradesh whose family income is up to ₹2,50,000.', 'Annual scholarship and non-refundable school fee assistance for SC/ST students.', 'Online via UP Scholarship Portal (https://scholarship.up.gov.in)', 'https://scholarship.up.gov.in',
        'ACTIVE', 'SOURCE_VERIFIED', 1, 'CERTIFIED_PUBLISHED',
        1, '["npi_pmcup"]', '{"source": "OFFICIAL_UP_GOV"}', datetime('now'), datetime('now'),
        'ELIGIBILITY_READY', 'CITIZEN', 'WELFARE_SCHEME', 1,
        0, 0, 'npi_pmcup',
        'OFFICIAL_VERIFIED', 'AUTHENTIC_OFFICIAL_METADATA', NULL, 'VERIFIED_ACTIVE'
    );

INSERT OR REPLACE INTO canonical_schemes (canonical_id, canonical_name, category, central_or_state, authority, jurisdiction, is_welfare_scheme, classification_type) VALUES ('npi_lpsup', 'Uttar Pradesh Kushtavastha Pension Yojana', 'Health & Wellness', 'state', 'Department of Empowerment of Persons with Disabilities, Government of Uttar Pradesh', 'STATE', 1, 'WELFARE_SCHEME');
INSERT OR REPLACE INTO schemes (id, canonical_name, authority_id, category_id, scheme_level, programme_kind, status, is_active, current_version_number, popularity_score, applicant_type, beneficiary_type, audience_type, lifecycle_status) VALUES ('npi_lpsup', 'Uttar Pradesh Kushtavastha Pension Yojana', 'auth_up_divyangjan_sashaktikaran_vibha', 'cat_health_and_wellness', 'state', 'DIRECT_BENEFIT', 'ACTIVE', 1, 1, 90.0, 'CITIZEN', 'individual', 'INDIVIDUAL', 'ACTIVE');
INSERT OR REPLACE INTO scheme_versions (id, scheme_id, version_number, status, summary, description, application_url, source_url, verification_status, applicant_type, beneficiary_type, audience_type, semantic_review_status, currentness_status, completeness_status, allow_institutional) VALUES ('sv_npi_lpsup_v1', 'npi_lpsup', 1, 'ACTIVE', 'Specialized health and livelihood pension scheme in Uttar Pradesh granting direct financial assistance of ₹3,000 per month via DBT to persons affected by leprosy residing in Uttar Pradesh.', 'Specialized health and livelihood pension scheme in Uttar Pradesh granting direct financial assistance of ₹3,000 per month via DBT to persons affected by leprosy residing in Uttar Pradesh.', 'https://sspy-up.gov.in', 'https://sspy-up.gov.in', 'STATUTORY_VERIFIED', 'individual', 'individual', 'DIRECT_CITIZEN_BENEFIT', 'not_reviewed', 'unknown', 'incomplete', 0);
DELETE FROM eligibility_rules WHERE scheme_version_id = 'sv_npi_lpsup_v1';
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_npi_lpsup_1', 'sv_npi_lpsup_v1', 'statutory', 'state', '==', '"Uttar Pradesh"', 1, 'STATUTORY_CRITERIA', 'Applicant must be a permanent resident of Uttar Pradesh', 'state == ''Uttar Pradesh''', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_npi_lpsup_2', 'sv_npi_lpsup_v1', 'statutory', 'has_disability', '==', 'true', 1, 'STATUTORY_CRITERIA', 'Applicant must be medically certified as affected by leprosy', 'has_disability == true', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
DELETE FROM benefits WHERE scheme_version_id = 'sv_npi_lpsup_v1';
INSERT INTO benefits (id, scheme_version_id, benefit_type, amount_type, fixed_amount, min_amount, max_amount, percentage, frequency, description, verification_status, tranche_number, benefit_version) VALUES ('ben_npi_lpsup_1', 'sv_npi_lpsup_v1', 'CASH_TRANSFER', 'FIXED', 3000.0, NULL, NULL, NULL, 'MONTHLY', 'Direct monthly pension assistance of ₹3,000', 'STATUTORY_VERIFIED', 1, '1.0.0');
DELETE FROM document_requirements WHERE scheme_version_id = 'sv_npi_lpsup_v1';
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_lpsup_1', 'sv_npi_lpsup_v1', 'Leprosy Medical Certificate issued by Chief Medical Officer (CMO)', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_lpsup_2', 'sv_npi_lpsup_v1', 'Uttar Pradesh Domicile Certificate', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_lpsup_3', 'sv_npi_lpsup_v1', 'Aadhaar Card', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_lpsup_4', 'sv_npi_lpsup_v1', 'Bank Account Passbook', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
DELETE FROM unverified_programmes_archive WHERE programme_id = 'npi_lpsup';
INSERT OR REPLACE INTO programme_discovery (
        programme_id, canonical_name, aliases, authority, ministry, department,
        jurisdiction, state_or_ut, programme_type, category, beneficiary_type,
        description, benefit_summary, application_route, official_url,
        currentness, source_status, eligibility_available, governance_status,
        is_certified, source_records, lineage, created_at, updated_at,
        eligibility_status, applicability, classification_type, is_welfare_scheme,
        is_commercial, is_administrative_service, canonical_scheme_id,
        description_status, pipeline_status_text, provisional_summary, source_verification_status
    ) VALUES (
        'npi_lpsup', 'Uttar Pradesh Kushtavastha Pension Yojana', '["Uttar Pradesh Kushtavastha Pension Yojana"]', 'Department of Empowerment of Persons with Disabilities, Government of Uttar Pradesh', 'Ministry of Divyangjan Empowerment, Government of Uttar Pradesh', 'Divyangjan Sashaktikaran Vibhag',
        'STATE', 'Uttar Pradesh', 'PENSION', 'Health & Wellness', 'individual',
        'Specialized health and livelihood pension scheme in Uttar Pradesh granting direct financial assistance of ₹3,000 per month via DBT to persons affected by leprosy residing in Uttar Pradesh.', '₹3,000 per month direct financial pension assistance transferred quarterly via DBT.', 'Online via UP SSPY Portal (https://sspy-up.gov.in)', 'https://sspy-up.gov.in',
        'ACTIVE', 'SOURCE_VERIFIED', 1, 'CERTIFIED_PUBLISHED',
        1, '["npi_lpsup"]', '{"source": "OFFICIAL_UP_GOV"}', datetime('now'), datetime('now'),
        'ELIGIBILITY_READY', 'CITIZEN', 'WELFARE_SCHEME', 1,
        0, 0, 'npi_lpsup',
        'OFFICIAL_VERIFIED', 'AUTHENTIC_OFFICIAL_METADATA', NULL, 'VERIFIED_ACTIVE'
    );

INSERT OR REPLACE INTO canonical_schemes (canonical_id, canonical_name, category, central_or_state, authority, jurisdiction, is_welfare_scheme, classification_type) VALUES ('npi_alaes', 'UP Divyangjan Sahayak Upkaran / Artificial Limbs Scheme', 'Disability & Special Ability', 'state', 'Department of Empowerment of Persons with Disabilities, Government of Uttar Pradesh', 'STATE', 1, 'WELFARE_SCHEME');
INSERT OR REPLACE INTO schemes (id, canonical_name, authority_id, category_id, scheme_level, programme_kind, status, is_active, current_version_number, popularity_score, applicant_type, beneficiary_type, audience_type, lifecycle_status) VALUES ('npi_alaes', 'UP Divyangjan Sahayak Upkaran / Artificial Limbs Scheme', 'auth_up_divyangjan_sashaktikaran_vibha', 'cat_disability_and_special_ability', 'state', 'DIRECT_BENEFIT', 'ACTIVE', 1, 1, 90.0, 'CITIZEN', 'individual', 'INDIVIDUAL', 'ACTIVE');
INSERT OR REPLACE INTO scheme_versions (id, scheme_id, version_number, status, summary, description, application_url, source_url, verification_status, applicant_type, beneficiary_type, audience_type, semantic_review_status, currentness_status, completeness_status, allow_institutional) VALUES ('sv_npi_alaes_v1', 'npi_alaes', 1, 'ACTIVE', 'Assistance scheme by Government of Uttar Pradesh providing free motorized tricycles, wheelchairs, crutches, hearing aids, braille equipment, and prosthetic artificial limbs to differently-abled citizens.', 'Assistance scheme by Government of Uttar Pradesh providing free motorized tricycles, wheelchairs, crutches, hearing aids, braille equipment, and prosthetic artificial limbs to differently-abled citizens.', 'https://divyangjan.upsdc.gov.in', 'https://divyangjan.upsdc.gov.in', 'STATUTORY_VERIFIED', 'individual', 'individual', 'DIRECT_CITIZEN_BENEFIT', 'not_reviewed', 'unknown', 'incomplete', 0);
DELETE FROM eligibility_rules WHERE scheme_version_id = 'sv_npi_alaes_v1';
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_npi_alaes_1', 'sv_npi_alaes_v1', 'statutory', 'state', '==', '"Uttar Pradesh"', 1, 'STATUTORY_CRITERIA', 'Applicant must be a permanent resident of Uttar Pradesh', 'state == ''Uttar Pradesh''', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_npi_alaes_2', 'sv_npi_alaes_v1', 'statutory', 'has_disability', '==', 'true', 1, 'STATUTORY_CRITERIA', 'Applicant must have a certified physical disability', 'has_disability == true', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_npi_alaes_3', 'sv_npi_alaes_v1', 'statutory', 'disability_percentage', '>=', '40', 1, 'STATUTORY_CRITERIA', 'Disability percentage must be 40% or higher', 'disability_percentage >= 40', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
DELETE FROM benefits WHERE scheme_version_id = 'sv_npi_alaes_v1';
INSERT INTO benefits (id, scheme_version_id, benefit_type, amount_type, fixed_amount, min_amount, max_amount, percentage, frequency, description, verification_status, tranche_number, benefit_version) VALUES ('ben_npi_alaes_1', 'sv_npi_alaes_v1', 'IN_KIND', 'FIXED', NULL, NULL, NULL, NULL, 'ONE_TIME', 'Free motorized tricycle, wheelchair, hearing aid, or prosthetic limb', 'STATUTORY_VERIFIED', 1, '1.0.0');
DELETE FROM document_requirements WHERE scheme_version_id = 'sv_npi_alaes_v1';
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_alaes_1', 'sv_npi_alaes_v1', 'Disability Certificate (40%+)', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_alaes_2', 'sv_npi_alaes_v1', 'Income Certificate', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_alaes_3', 'sv_npi_alaes_v1', 'Uttar Pradesh Domicile Proof', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_npi_alaes_4', 'sv_npi_alaes_v1', 'Aadhaar Card', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
DELETE FROM unverified_programmes_archive WHERE programme_id = 'npi_alaes';
INSERT OR REPLACE INTO programme_discovery (
        programme_id, canonical_name, aliases, authority, ministry, department,
        jurisdiction, state_or_ut, programme_type, category, beneficiary_type,
        description, benefit_summary, application_route, official_url,
        currentness, source_status, eligibility_available, governance_status,
        is_certified, source_records, lineage, created_at, updated_at,
        eligibility_status, applicability, classification_type, is_welfare_scheme,
        is_commercial, is_administrative_service, canonical_scheme_id,
        description_status, pipeline_status_text, provisional_summary, source_verification_status
    ) VALUES (
        'npi_alaes', 'UP Divyangjan Sahayak Upkaran / Artificial Limbs Scheme', '["UP Divyangjan Sahayak Upkaran / Artificial Limbs Scheme"]', 'Department of Empowerment of Persons with Disabilities, Government of Uttar Pradesh', 'Ministry of Divyangjan Empowerment, Government of Uttar Pradesh', 'Divyangjan Sashaktikaran Vibhag',
        'STATE', 'Uttar Pradesh', 'GRANT', 'Disability & Special Ability', 'individual',
        'Assistance scheme by Government of Uttar Pradesh providing free motorized tricycles, wheelchairs, crutches, hearing aids, braille equipment, and prosthetic artificial limbs to differently-abled citizens.', '100% free distribution of assistive devices, tricycles, and artificial limbs.', 'Online via UP Divyangjan Portal (https://divyangjan.upsdc.gov.in)', 'https://divyangjan.upsdc.gov.in',
        'ACTIVE', 'SOURCE_VERIFIED', 1, 'CERTIFIED_PUBLISHED',
        1, '["npi_alaes"]', '{"source": "OFFICIAL_UP_GOV"}', datetime('now'), datetime('now'),
        'ELIGIBILITY_READY', 'CITIZEN', 'WELFARE_SCHEME', 1,
        0, 0, 'npi_alaes',
        'OFFICIAL_VERIFIED', 'AUTHENTIC_OFFICIAL_METADATA', NULL, 'VERIFIED_ACTIVE'
    );

INSERT OR REPLACE INTO canonical_schemes (canonical_id, canonical_name, category, central_or_state, authority, jurisdiction, is_welfare_scheme, classification_type) VALUES ('myscheme_mppcy', 'Sant Ravidas / Medhavi Chhatra Puraskar Yojana (UPBOCW)', 'Education & Learning', 'state', 'UP Building and Other Construction Workers Welfare Board', 'STATE', 1, 'WELFARE_SCHEME');
INSERT OR REPLACE INTO schemes (id, canonical_name, authority_id, category_id, scheme_level, programme_kind, status, is_active, current_version_number, popularity_score, applicant_type, beneficiary_type, audience_type, lifecycle_status) VALUES ('myscheme_mppcy', 'Sant Ravidas / Medhavi Chhatra Puraskar Yojana (UPBOCW)', 'auth_up_upbocw_board', 'cat_education_and_learning', 'state', 'DIRECT_BENEFIT', 'ACTIVE', 1, 1, 90.0, 'CITIZEN', 'student', 'INDIVIDUAL', 'ACTIVE');
INSERT OR REPLACE INTO scheme_versions (id, scheme_id, version_number, status, summary, description, application_url, source_url, verification_status, applicant_type, beneficiary_type, audience_type, semantic_review_status, currentness_status, completeness_status, allow_institutional) VALUES ('sv_myscheme_mppcy_v1', 'myscheme_mppcy', 1, 'ACTIVE', 'Cash award and merit scholarship for children of registered construction workers in Uttar Pradesh who pass Class 10, 12, ITI, or graduation examinations with 55% or more marks.', 'Cash award and merit scholarship for children of registered construction workers in Uttar Pradesh who pass Class 10, 12, ITI, or graduation examinations with 55% or more marks.', 'https://upbocw.in', 'https://upbocw.in', 'STATUTORY_VERIFIED', 'individual', 'student', 'DIRECT_CITIZEN_BENEFIT', 'not_reviewed', 'unknown', 'incomplete', 0);
DELETE FROM eligibility_rules WHERE scheme_version_id = 'sv_myscheme_mppcy_v1';
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_myscheme_mppcy_1', 'sv_myscheme_mppcy_v1', 'statutory', 'state', '==', '"Uttar Pradesh"', 1, 'STATUTORY_CRITERIA', 'Child must be a resident of Uttar Pradesh', 'state == ''Uttar Pradesh''', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_myscheme_mppcy_2', 'sv_myscheme_mppcy_v1', 'statutory', 'is_student', '==', 'true', 1, 'STATUTORY_CRITERIA', 'Child must be an enrolled student who passed qualifying examination with 55%+ marks', 'is_student == true', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_myscheme_mppcy_3', 'sv_myscheme_mppcy_v1', 'statutory', 'is_registered_worker', '==', 'true', 1, 'STATUTORY_CRITERIA', 'Parent must be a registered worker under UPBOCW Board', 'is_registered_worker == true', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
DELETE FROM benefits WHERE scheme_version_id = 'sv_myscheme_mppcy_v1';
INSERT INTO benefits (id, scheme_version_id, benefit_type, amount_type, fixed_amount, min_amount, max_amount, percentage, frequency, description, verification_status, tranche_number, benefit_version) VALUES ('ben_myscheme_mppcy_1', 'sv_myscheme_mppcy_v1', 'CASH_TRANSFER', 'VARIABLE', 10000.0, 4000.0, 22000.0, NULL, 'ONE_TIME', 'Merit cash reward of ₹4,000 to ₹22,000', 'STATUTORY_VERIFIED', 1, '1.0.0');
DELETE FROM document_requirements WHERE scheme_version_id = 'sv_myscheme_mppcy_v1';
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_mppcy_1', 'sv_myscheme_mppcy_v1', 'UPBOCW Labour Shramik Card', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_mppcy_2', 'sv_myscheme_mppcy_v1', 'Marksheet showing 55%+ marks', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_mppcy_3', 'sv_myscheme_mppcy_v1', 'Admission Certificate in next class / college', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_mppcy_4', 'sv_myscheme_mppcy_v1', 'Aadhaar Card', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_mppcy_5', 'sv_myscheme_mppcy_v1', 'Bank Account Details', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
DELETE FROM unverified_programmes_archive WHERE programme_id = 'myscheme_mppcy';
INSERT OR REPLACE INTO programme_discovery (
        programme_id, canonical_name, aliases, authority, ministry, department,
        jurisdiction, state_or_ut, programme_type, category, beneficiary_type,
        description, benefit_summary, application_route, official_url,
        currentness, source_status, eligibility_available, governance_status,
        is_certified, source_records, lineage, created_at, updated_at,
        eligibility_status, applicability, classification_type, is_welfare_scheme,
        is_commercial, is_administrative_service, canonical_scheme_id,
        description_status, pipeline_status_text, provisional_summary, source_verification_status
    ) VALUES (
        'myscheme_mppcy', 'Sant Ravidas / Medhavi Chhatra Puraskar Yojana (UPBOCW)', '["Sant Ravidas / Medhavi Chhatra Puraskar Yojana (UPBOCW)"]', 'UP Building and Other Construction Workers Welfare Board', 'Labour Department, Government of Uttar Pradesh', 'UPBOCW Board',
        'STATE', 'Uttar Pradesh', 'SCHOLARSHIP', 'Education & Learning', 'student',
        'Cash award and merit scholarship for children of registered construction workers in Uttar Pradesh who pass Class 10, 12, ITI, or graduation examinations with 55% or more marks.', 'Merit cash reward from ₹4,000 to ₹22,000 based on marks and class passed.', 'Online via UPBOCW Portal (https://upbocw.in)', 'https://upbocw.in',
        'ACTIVE', 'SOURCE_VERIFIED', 1, 'CERTIFIED_PUBLISHED',
        1, '["myscheme_mppcy"]', '{"source": "OFFICIAL_UP_GOV"}', datetime('now'), datetime('now'),
        'ELIGIBILITY_READY', 'CITIZEN', 'WELFARE_SCHEME', 1,
        0, 0, 'myscheme_mppcy',
        'OFFICIAL_VERIFIED', 'AUTHENTIC_OFFICIAL_METADATA', NULL, 'VERIFIED_ACTIVE'
    );

INSERT OR REPLACE INTO canonical_schemes (canonical_id, canonical_name, category, central_or_state, authority, jurisdiction, is_welfare_scheme, classification_type) VALUES ('myscheme_dapjsss', 'Dr. APJ Abdul Kalam Shramik Pravidhik Shiksha Sahaayata Yojana', 'Education & Learning', 'state', 'UP Building and Other Construction Workers Welfare Board', 'STATE', 1, 'WELFARE_SCHEME');
INSERT OR REPLACE INTO schemes (id, canonical_name, authority_id, category_id, scheme_level, programme_kind, status, is_active, current_version_number, popularity_score, applicant_type, beneficiary_type, audience_type, lifecycle_status) VALUES ('myscheme_dapjsss', 'Dr. APJ Abdul Kalam Shramik Pravidhik Shiksha Sahaayata Yojana', 'auth_up_upbocw_board', 'cat_education_and_learning', 'state', 'DIRECT_BENEFIT', 'ACTIVE', 1, 1, 90.0, 'CITIZEN', 'student', 'INDIVIDUAL', 'ACTIVE');
INSERT OR REPLACE INTO scheme_versions (id, scheme_id, version_number, status, summary, description, application_url, source_url, verification_status, applicant_type, beneficiary_type, audience_type, semantic_review_status, currentness_status, completeness_status, allow_institutional) VALUES ('sv_myscheme_dapjsss_v1', 'myscheme_dapjsss', 1, 'ACTIVE', 'Technical and higher education fee assistance scheme for children of registered construction workers in Uttar Pradesh admitted to government or recognized engineering, polytechnic, medical, or management colleges.', 'Technical and higher education fee assistance scheme for children of registered construction workers in Uttar Pradesh admitted to government or recognized engineering, polytechnic, medical, or management colleges.', 'https://upbocw.in', 'https://upbocw.in', 'STATUTORY_VERIFIED', 'individual', 'student', 'DIRECT_CITIZEN_BENEFIT', 'not_reviewed', 'unknown', 'incomplete', 0);
DELETE FROM eligibility_rules WHERE scheme_version_id = 'sv_myscheme_dapjsss_v1';
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_myscheme_dapjsss_1', 'sv_myscheme_dapjsss_v1', 'statutory', 'state', '==', '"Uttar Pradesh"', 1, 'STATUTORY_CRITERIA', 'Student must be a resident of Uttar Pradesh', 'state == ''Uttar Pradesh''', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_myscheme_dapjsss_2', 'sv_myscheme_dapjsss_v1', 'statutory', 'is_student', '==', 'true', 1, 'STATUTORY_CRITERIA', 'Student must be admitted to recognized technical / degree college', 'is_student == true', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope) VALUES ('rule_myscheme_dapjsss_3', 'sv_myscheme_dapjsss_v1', 'statutory', 'is_registered_worker', '==', 'true', 1, 'STATUTORY_CRITERIA', 'Parent must be an actively registered UPBOCW construction worker', 'is_registered_worker == true', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
DELETE FROM benefits WHERE scheme_version_id = 'sv_myscheme_dapjsss_v1';
INSERT INTO benefits (id, scheme_version_id, benefit_type, amount_type, fixed_amount, min_amount, max_amount, percentage, frequency, description, verification_status, tranche_number, benefit_version) VALUES ('ben_myscheme_dapjsss_1', 'sv_myscheme_dapjsss_v1', 'FEE_REIMBURSEMENT', 'VARIABLE', NULL, 20000.0, 100000.0, NULL, 'ANNUAL', 'Full tuition fee reimbursement and educational grant', 'STATUTORY_VERIFIED', 1, '1.0.0');
DELETE FROM document_requirements WHERE scheme_version_id = 'sv_myscheme_dapjsss_v1';
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_dapjsss_1', 'sv_myscheme_dapjsss_v1', 'UPBOCW Shramik Card', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_dapjsss_2', 'sv_myscheme_dapjsss_v1', 'Technical College Admission Letter & Fee Receipt', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_dapjsss_3', 'sv_myscheme_dapjsss_v1', 'Aadhaar Card', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_dapjsss_4', 'sv_myscheme_dapjsss_v1', 'Marksheet', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category) VALUES ('doc_myscheme_dapjsss_5', 'sv_myscheme_dapjsss_v1', 'Bank Account Passbook', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
DELETE FROM unverified_programmes_archive WHERE programme_id = 'myscheme_dapjsss';
INSERT OR REPLACE INTO programme_discovery (
        programme_id, canonical_name, aliases, authority, ministry, department,
        jurisdiction, state_or_ut, programme_type, category, beneficiary_type,
        description, benefit_summary, application_route, official_url,
        currentness, source_status, eligibility_available, governance_status,
        is_certified, source_records, lineage, created_at, updated_at,
        eligibility_status, applicability, classification_type, is_welfare_scheme,
        is_commercial, is_administrative_service, canonical_scheme_id,
        description_status, pipeline_status_text, provisional_summary, source_verification_status
    ) VALUES (
        'myscheme_dapjsss', 'Dr. APJ Abdul Kalam Shramik Pravidhik Shiksha Sahaayata Yojana', '["Dr. APJ Abdul Kalam Shramik Pravidhik Shiksha Sahaayata Yojana"]', 'UP Building and Other Construction Workers Welfare Board', 'Labour Department, Government of Uttar Pradesh', 'UPBOCW Board',
        'STATE', 'Uttar Pradesh', 'SCHOLARSHIP', 'Education & Learning', 'student',
        'Technical and higher education fee assistance scheme for children of registered construction workers in Uttar Pradesh admitted to government or recognized engineering, polytechnic, medical, or management colleges.', '100% reimbursement of tuition fees and exam fees plus annual hostel mess allowance.', 'Online via UPBOCW Portal (https://upbocw.in)', 'https://upbocw.in',
        'ACTIVE', 'SOURCE_VERIFIED', 1, 'CERTIFIED_PUBLISHED',
        1, '["myscheme_dapjsss"]', '{"source": "OFFICIAL_UP_GOV"}', datetime('now'), datetime('now'),
        'ELIGIBILITY_READY', 'CITIZEN', 'WELFARE_SCHEME', 1,
        0, 0, 'myscheme_dapjsss',
        'OFFICIAL_VERIFIED', 'AUTHENTIC_OFFICIAL_METADATA', NULL, 'VERIFIED_ACTIVE'
    );
