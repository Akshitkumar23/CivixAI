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

