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
