INSERT OR REPLACE INTO schemes (
                id, canonical_name, authority_id, category_id, scheme_level,
                programme_kind, status, is_active, current_version_number,
                popularity_score, created_at, updated_at, applicant_type,
                beneficiary_type, audience_type, lifecycle_status
            ) VALUES ('state_up_uttar_pradesh_vridhavastha_pensi', 'Uttar Pradesh Vridhavastha Pension Yojana', 'auth_up_social_welfare_department', 'cat_pension', 'state', 'DIRECT_BENEFIT', 'ACTIVE', 1, 1, 95.0, '2026-11-29 20:08:43', '2026-11-29 20:08:43', 'CITIZEN', 'individual', 'INDIVIDUAL', 'ACTIVE');
INSERT OR REPLACE INTO scheme_versions (
                id, scheme_id, version_number, status, summary, description,
                application_url, source_url, applicant_type, beneficiary_type,
                verification_status
            ) VALUES ('sv_state_up_uttar_pradesh_vridhavastha_pensi_v1', 'state_up_uttar_pradesh_vridhavastha_pensi', 1, 'ACTIVE', 'Flagship social security pension scheme by Government of Uttar Pradesh providing direct monthly financial assistance of ₹1,000 (transferred quarterly via DBT) to senior citizens aged 60 years and above living below the poverty line in rural and urban areas.', 'Flagship social security pension scheme by Government of Uttar Pradesh providing direct monthly financial assistance of ₹1,000 (transferred quarterly via DBT) to senior citizens aged 60 years and above living below the poverty line in rural and urban areas.', 'https://sspy-up.gov.in', 'https://sspy-up.gov.in', 'individual', 'individual', 'STATUTORY_VERIFIED');
DELETE FROM eligibility_rules WHERE scheme_version_id = 'sv_state_up_uttar_pradesh_vridhavastha_pensi_v1';
DELETE FROM benefits WHERE scheme_version_id = 'sv_state_up_uttar_pradesh_vridhavastha_pensi_v1';
DELETE FROM document_requirements WHERE scheme_version_id = 'sv_state_up_uttar_pradesh_vridhavastha_pensi_v1';
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope)
                VALUES ('rule_state_up_uttar_pradesh_vridhavastha_pensi_1', 'sv_state_up_uttar_pradesh_vridhavastha_pensi_v1', 'statutory', 'age', '>=', '60', 1, 'STATUTORY_CRITERIA', 'Citizen must be 60 years of age or older', 'age >= 60', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope)
                VALUES ('rule_state_up_uttar_pradesh_vridhavastha_pensi_2', 'sv_state_up_uttar_pradesh_vridhavastha_pensi_v1', 'statutory', 'state', '==', 'Uttar Pradesh', 1, 'STATUTORY_CRITERIA', 'Applicant must be a permanent resident of Uttar Pradesh', 'state == ''Uttar Pradesh''', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope)
                VALUES ('rule_state_up_uttar_pradesh_vridhavastha_pensi_3', 'sv_state_up_uttar_pradesh_vridhavastha_pensi_v1', 'statutory', 'annual_income', '<=', '56460', 1, 'STATUTORY_CRITERIA', 'Annual family income must not exceed ₹46,080 in rural areas or ₹56,460 in urban areas', 'annual_income <= 56460', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope)
                VALUES ('rule_state_up_uttar_pradesh_vridhavastha_pensi_4', 'sv_state_up_uttar_pradesh_vridhavastha_pensi_v1', 'statutory', 'has_other_pension', '==', 'false', 1, 'STATUTORY_CRITERIA', 'Applicant must not be receiving any other government pension', 'has_other_pension == false', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO benefits (id, scheme_version_id, benefit_type, amount_type, fixed_amount, min_amount, max_amount, percentage, frequency, description, verification_status)
                VALUES ('ben_state_up_uttar_pradesh_vridhavastha_pensi_1', 'sv_state_up_uttar_pradesh_vridhavastha_pensi_v1', 'CASH_TRANSFER', 'FIXED', 1000.0, NULL, NULL, NULL, 'MONTHLY', 'Direct Benefit Transfer of ₹1,000 per month (disbursed quarterly as ₹3,000)', 'STATUTORY_VERIFIED');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category)
                VALUES ('doc_state_up_uttar_pradesh_vridhavastha_pensi_1', 'sv_state_up_uttar_pradesh_vridhavastha_pensi_v1', 'Aadhaar Card', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category)
                VALUES ('doc_state_up_uttar_pradesh_vridhavastha_pensi_2', 'sv_state_up_uttar_pradesh_vridhavastha_pensi_v1', 'Uttar Pradesh Domicile Certificate', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category)
                VALUES ('doc_state_up_uttar_pradesh_vridhavastha_pensi_3', 'sv_state_up_uttar_pradesh_vridhavastha_pensi_v1', 'Income Certificate', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category)
                VALUES ('doc_state_up_uttar_pradesh_vridhavastha_pensi_4', 'sv_state_up_uttar_pradesh_vridhavastha_pensi_v1', 'Age Proof (Aadhaar/Voter ID)', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category)
                VALUES ('doc_state_up_uttar_pradesh_vridhavastha_pensi_5', 'sv_state_up_uttar_pradesh_vridhavastha_pensi_v1', 'Bank Account Passbook', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT OR REPLACE INTO programme_discovery (
                programme_id, canonical_name, authority, ministry, department,
                jurisdiction, state_or_ut, programme_type, category,
                beneficiary_type, description, benefit_summary, application_route,
                official_url, currentness, source_status, eligibility_available,
                eligibility_status, is_certified, applicability, classification_type,
                is_welfare_scheme, is_commercial, is_administrative_service,
                canonical_scheme_id, description_status, provisional_summary,
                created_at, updated_at
            ) VALUES (
                'state_up_uttar_pradesh_vridhavastha_pensi', 'Uttar Pradesh Vridhavastha Pension Yojana', 'Social Welfare Department, Government of Uttar Pradesh', 'Ministry of Social Welfare, Government of Uttar Pradesh', 'Social Welfare Department',
                'STATE', 'Uttar Pradesh', 'PENSION', 'Pension',
                'individual', 'Flagship social security pension scheme by Government of Uttar Pradesh providing direct monthly financial assistance of ₹1,000 (transferred quarterly via DBT) to senior citizens aged 60 years and above living below the poverty line in rural and urban areas.', '₹1,000 per month (₹3,000 quarterly) direct bank transfer into beneficiary account.', 'Online via Uttar Pradesh SSPY Portal (https://sspy-up.gov.in)',
                'https://sspy-up.gov.in', 'ACTIVE', 'SOURCE_VERIFIED', 1,
                'ELIGIBILITY_READY', 1, 'CITIZEN', 'CITIZEN_WELFARE',
                1, 0, 0,
                'state_up_uttar_pradesh_vridhavastha_pensi', 'OFFICIAL_VERIFIED', NULL,
                '2026-11-29 20:08:43', '2026-11-29 20:08:43'
            );
DELETE FROM unverified_programmes_archive WHERE programme_id = 'state_up_uttar_pradesh_vridhavastha_pensi';
INSERT OR REPLACE INTO schemes (
                id, canonical_name, authority_id, category_id, scheme_level,
                programme_kind, status, is_active, current_version_number,
                popularity_score, created_at, updated_at, applicant_type,
                beneficiary_type, audience_type, lifecycle_status
            ) VALUES ('npi_wpup', 'Widow Pension - Uttar Pradesh (Pati Ki Mrityuoparant Nirashrit Mahila Pension)', 'auth_up_women_welfare_department', 'cat_pension', 'state', 'DIRECT_BENEFIT', 'ACTIVE', 1, 1, 95.0, '2026-11-29 20:08:43', '2026-11-29 20:08:43', 'CITIZEN', 'individual', 'INDIVIDUAL', 'ACTIVE');
INSERT OR REPLACE INTO scheme_versions (
                id, scheme_id, version_number, status, summary, description,
                application_url, source_url, applicant_type, beneficiary_type,
                verification_status
            ) VALUES ('sv_npi_wpup_v1', 'npi_wpup', 1, 'ACTIVE', 'Social security pension programme administered by Government of Uttar Pradesh granting ₹1,000 per month financial assistance via DBT to destitute widows aged 18 years and above residing in Uttar Pradesh whose annual family income is within poverty limits.', 'Social security pension programme administered by Government of Uttar Pradesh granting ₹1,000 per month financial assistance via DBT to destitute widows aged 18 years and above residing in Uttar Pradesh whose annual family income is within poverty limits.', 'https://sspy-up.gov.in', 'https://sspy-up.gov.in', 'individual', 'individual', 'STATUTORY_VERIFIED');
DELETE FROM eligibility_rules WHERE scheme_version_id = 'sv_npi_wpup_v1';
DELETE FROM benefits WHERE scheme_version_id = 'sv_npi_wpup_v1';
DELETE FROM document_requirements WHERE scheme_version_id = 'sv_npi_wpup_v1';
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope)
                VALUES ('rule_npi_wpup_1', 'sv_npi_wpup_v1', 'statutory', 'gender', '==', 'FEMALE', 1, 'STATUTORY_CRITERIA', 'Applicant must be female', 'gender == ''FEMALE''', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope)
                VALUES ('rule_npi_wpup_2', 'sv_npi_wpup_v1', 'statutory', 'marital_status', '==', 'WIDOW', 1, 'STATUTORY_CRITERIA', 'Applicant must be a widow (husband deceased)', 'marital_status == ''WIDOW''', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope)
                VALUES ('rule_npi_wpup_3', 'sv_npi_wpup_v1', 'statutory', 'age', '>=', '18', 1, 'STATUTORY_CRITERIA', 'Applicant must be 18 years of age or older', 'age >= 18', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope)
                VALUES ('rule_npi_wpup_4', 'sv_npi_wpup_v1', 'statutory', 'state', '==', 'Uttar Pradesh', 1, 'STATUTORY_CRITERIA', 'Applicant must be a resident of Uttar Pradesh', 'state == ''Uttar Pradesh''', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope)
                VALUES ('rule_npi_wpup_5', 'sv_npi_wpup_v1', 'statutory', 'annual_income', '<=', '200000', 1, 'STATUTORY_CRITERIA', 'Annual family income must not exceed ₹2,00,000', 'annual_income <= 200000', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope)
                VALUES ('rule_npi_wpup_6', 'sv_npi_wpup_v1', 'statutory', 'has_other_pension', '==', 'false', 1, 'STATUTORY_CRITERIA', 'Applicant must not be receiving any other government pension', 'has_other_pension == false', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO benefits (id, scheme_version_id, benefit_type, amount_type, fixed_amount, min_amount, max_amount, percentage, frequency, description, verification_status)
                VALUES ('ben_npi_wpup_1', 'sv_npi_wpup_v1', 'CASH_TRANSFER', 'FIXED', 1000.0, NULL, NULL, NULL, 'MONTHLY', 'Direct monthly pension assistance of ₹1,000', 'STATUTORY_VERIFIED');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category)
                VALUES ('doc_npi_wpup_1', 'sv_npi_wpup_v1', 'Death Certificate of Husband', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category)
                VALUES ('doc_npi_wpup_2', 'sv_npi_wpup_v1', 'Aadhaar Card', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category)
                VALUES ('doc_npi_wpup_3', 'sv_npi_wpup_v1', 'Uttar Pradesh Domicile Certificate', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category)
                VALUES ('doc_npi_wpup_4', 'sv_npi_wpup_v1', 'Income Certificate', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category)
                VALUES ('doc_npi_wpup_5', 'sv_npi_wpup_v1', 'Bank Account Passbook', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT OR REPLACE INTO programme_discovery (
                programme_id, canonical_name, authority, ministry, department,
                jurisdiction, state_or_ut, programme_type, category,
                beneficiary_type, description, benefit_summary, application_route,
                official_url, currentness, source_status, eligibility_available,
                eligibility_status, is_certified, applicability, classification_type,
                is_welfare_scheme, is_commercial, is_administrative_service,
                canonical_scheme_id, description_status, provisional_summary,
                created_at, updated_at
            ) VALUES (
                'npi_wpup', 'Widow Pension - Uttar Pradesh (Pati Ki Mrityuoparant Nirashrit Mahila Pension)', 'Department of Women and Child Development, Government of Uttar Pradesh', 'Ministry of Women Welfare, Government of Uttar Pradesh', 'Women Welfare Department',
                'STATE', 'Uttar Pradesh', 'PENSION', 'Pension',
                'individual', 'Social security pension programme administered by Government of Uttar Pradesh granting ₹1,000 per month financial assistance via DBT to destitute widows aged 18 years and above residing in Uttar Pradesh whose annual family income is within poverty limits.', '₹1,000 per month direct benefit transfer (quarterly disbursement of ₹3,000).', 'Online via UP SSPY Portal (https://sspy-up.gov.in)',
                'https://sspy-up.gov.in', 'ACTIVE', 'SOURCE_VERIFIED', 1,
                'ELIGIBILITY_READY', 1, 'CITIZEN', 'CITIZEN_WELFARE',
                1, 0, 0,
                'npi_wpup', 'OFFICIAL_VERIFIED', NULL,
                '2026-11-29 20:08:43', '2026-11-29 20:08:43'
            );
DELETE FROM unverified_programmes_archive WHERE programme_id = 'npi_wpup';
INSERT OR REPLACE INTO schemes (
                id, canonical_name, authority_id, category_id, scheme_level,
                programme_kind, status, is_active, current_version_number,
                popularity_score, created_at, updated_at, applicant_type,
                beneficiary_type, audience_type, lifecycle_status
            ) VALUES ('npi_mpss', 'Post-matric Scholarship Scheme - Uttar Pradesh', 'auth_up_scholarship_division', 'cat_scholarship', 'state', 'DIRECT_BENEFIT', 'ACTIVE', 1, 1, 95.0, '2026-11-29 20:08:43', '2026-11-29 20:08:43', 'CITIZEN', 'student', 'INDIVIDUAL', 'ACTIVE');
INSERT OR REPLACE INTO scheme_versions (
                id, scheme_id, version_number, status, summary, description,
                application_url, source_url, applicant_type, beneficiary_type,
                verification_status
            ) VALUES ('sv_npi_mpss_v1', 'npi_mpss', 1, 'ACTIVE', 'State statutory educational assistance scheme by Government of Uttar Pradesh providing full tuition fee reimbursement and monthly maintenance allowances to students enrolled in post-matriculation courses (Class 11, 12, undergraduate, BTech, diploma, postgraduate) in recognized institutions.', 'State statutory educational assistance scheme by Government of Uttar Pradesh providing full tuition fee reimbursement and monthly maintenance allowances to students enrolled in post-matriculation courses (Class 11, 12, undergraduate, BTech, diploma, postgraduate) in recognized institutions.', 'https://scholarship.up.gov.in', 'https://scholarship.up.gov.in', 'individual', 'student', 'STATUTORY_VERIFIED');
DELETE FROM eligibility_rules WHERE scheme_version_id = 'sv_npi_mpss_v1';
DELETE FROM benefits WHERE scheme_version_id = 'sv_npi_mpss_v1';
DELETE FROM document_requirements WHERE scheme_version_id = 'sv_npi_mpss_v1';
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope)
                VALUES ('rule_npi_mpss_1', 'sv_npi_mpss_v1', 'statutory', 'is_student', '==', 'true', 1, 'STATUTORY_CRITERIA', 'Applicant must be an actively enrolled student', 'is_student == true', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope)
                VALUES ('rule_npi_mpss_2', 'sv_npi_mpss_v1', 'statutory', 'course_level', 'in', 'POST_MATRIC', 1, 'STATUTORY_CRITERIA', 'Must be enrolled in Class 11, 12, UG, BTech, Diploma, PG, or recognized professional course', 'course_level in [''11'', ''12'', ''UG'', ''BTECH'', ''DIPLOMA'', ''PG'']', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope)
                VALUES ('rule_npi_mpss_3', 'sv_npi_mpss_v1', 'statutory', 'state', '==', 'Uttar Pradesh', 1, 'STATUTORY_CRITERIA', 'Applicant must be a domicile of Uttar Pradesh', 'state == ''Uttar Pradesh''', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope)
                VALUES ('rule_npi_mpss_4', 'sv_npi_mpss_v1', 'statutory', 'annual_family_income', '<=', '250000', 1, 'STATUTORY_CRITERIA', 'Annual family income must not exceed ₹2.5 Lakh for SC/ST or ₹2 Lakh for General/OBC/Minority', 'annual_family_income <= 250000', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO benefits (id, scheme_version_id, benefit_type, amount_type, fixed_amount, min_amount, max_amount, percentage, frequency, description, verification_status)
                VALUES ('ben_npi_mpss_1', 'sv_npi_mpss_v1', 'FEE_REIMBURSEMENT', 'VARIABLE', NULL, 5000.0, 50000.0, NULL, 'ANNUAL', 'Full tuition fee reimbursement and maintenance allowance', 'STATUTORY_VERIFIED');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category)
                VALUES ('doc_npi_mpss_1', 'sv_npi_mpss_v1', 'Aadhaar Card', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category)
                VALUES ('doc_npi_mpss_2', 'sv_npi_mpss_v1', 'Uttar Pradesh Domicile Certificate', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category)
                VALUES ('doc_npi_mpss_3', 'sv_npi_mpss_v1', 'College Admission / Fee Receipt', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category)
                VALUES ('doc_npi_mpss_4', 'sv_npi_mpss_v1', 'Income Certificate', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category)
                VALUES ('doc_npi_mpss_5', 'sv_npi_mpss_v1', 'Previous Year Marksheet', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category)
                VALUES ('doc_npi_mpss_6', 'sv_npi_mpss_v1', 'Bank Account Details', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT OR REPLACE INTO programme_discovery (
                programme_id, canonical_name, authority, ministry, department,
                jurisdiction, state_or_ut, programme_type, category,
                beneficiary_type, description, benefit_summary, application_route,
                official_url, currentness, source_status, eligibility_available,
                eligibility_status, is_certified, applicability, classification_type,
                is_welfare_scheme, is_commercial, is_administrative_service,
                canonical_scheme_id, description_status, provisional_summary,
                created_at, updated_at
            ) VALUES (
                'npi_mpss', 'Post-matric Scholarship Scheme - Uttar Pradesh', 'Social Welfare / Backward Classes Welfare Department, Government of Uttar Pradesh', 'Social Welfare Department, Government of Uttar Pradesh', 'Scholarship Division',
                'STATE', 'Uttar Pradesh', 'SCHOLARSHIP', 'Scholarship',
                'student', 'State statutory educational assistance scheme by Government of Uttar Pradesh providing full tuition fee reimbursement and monthly maintenance allowances to students enrolled in post-matriculation courses (Class 11, 12, undergraduate, BTech, diploma, postgraduate) in recognized institutions.', '100% tuition fee reimbursement as approved by regulatory body plus monthly non-refundable maintenance allowance.', 'Online via UP Scholarship Portal (https://scholarship.up.gov.in)',
                'https://scholarship.up.gov.in', 'ACTIVE', 'SOURCE_VERIFIED', 1,
                'ELIGIBILITY_READY', 1, 'CITIZEN', 'CITIZEN_WELFARE',
                1, 0, 0,
                'npi_mpss', 'OFFICIAL_VERIFIED', NULL,
                '2026-11-29 20:08:43', '2026-11-29 20:08:43'
            );
DELETE FROM unverified_programmes_archive WHERE programme_id = 'npi_mpss';
INSERT OR REPLACE INTO schemes (
                id, canonical_name, authority_id, category_id, scheme_level,
                programme_kind, status, is_active, current_version_number,
                popularity_score, created_at, updated_at, applicant_type,
                beneficiary_type, audience_type, lifecycle_status
            ) VALUES ('state_up_swami_vivekananda_yuva_sashaktikaran', 'Swami Vivekananda Yuva Sashaktikaran Yojana (Free Tablet/Smartphone)', 'auth_up_digishakti_directorate', 'cat_education_and_skill', 'state', 'DIRECT_BENEFIT', 'ACTIVE', 1, 1, 95.0, '2026-11-29 20:08:43', '2026-11-29 20:08:43', 'CITIZEN', 'student', 'INDIVIDUAL', 'ACTIVE');
INSERT OR REPLACE INTO scheme_versions (
                id, scheme_id, version_number, status, summary, description,
                application_url, source_url, applicant_type, beneficiary_type,
                verification_status
            ) VALUES ('sv_state_up_swami_vivekananda_yuva_sashaktikaran_v1', 'state_up_swami_vivekananda_yuva_sashaktikaran', 1, 'ACTIVE', 'Flagship digital empowerment initiative by Government of Uttar Pradesh under DigiShakti portal distributing free tablets and smartphones to youth enrolled in higher education, engineering, polytechnic, ITI, and skill development courses to access civic and educational resources.', 'Flagship digital empowerment initiative by Government of Uttar Pradesh under DigiShakti portal distributing free tablets and smartphones to youth enrolled in higher education, engineering, polytechnic, ITI, and skill development courses to access civic and educational resources.', 'https://digishakti.up.gov.in', 'https://digishakti.up.gov.in', 'individual', 'student', 'STATUTORY_VERIFIED');
DELETE FROM eligibility_rules WHERE scheme_version_id = 'sv_state_up_swami_vivekananda_yuva_sashaktikaran_v1';
DELETE FROM benefits WHERE scheme_version_id = 'sv_state_up_swami_vivekananda_yuva_sashaktikaran_v1';
DELETE FROM document_requirements WHERE scheme_version_id = 'sv_state_up_swami_vivekananda_yuva_sashaktikaran_v1';
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope)
                VALUES ('rule_state_up_swami_vivekananda_yuva_sashaktikaran_1', 'sv_state_up_swami_vivekananda_yuva_sashaktikaran_v1', 'statutory', 'is_student', '==', 'true', 1, 'STATUTORY_CRITERIA', 'Applicant must be currently enrolled in higher education / technical / skill course', 'is_student == true', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope)
                VALUES ('rule_state_up_swami_vivekananda_yuva_sashaktikaran_2', 'sv_state_up_swami_vivekananda_yuva_sashaktikaran_v1', 'statutory', 'state', '==', 'Uttar Pradesh', 1, 'STATUTORY_CRITERIA', 'Applicant must be a permanent resident of Uttar Pradesh', 'state == ''Uttar Pradesh''', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope)
                VALUES ('rule_state_up_swami_vivekananda_yuva_sashaktikaran_3', 'sv_state_up_swami_vivekananda_yuva_sashaktikaran_v1', 'statutory', 'age', '>=', '18', 1, 'STATUTORY_CRITERIA', 'Applicant must be between 18 and 35 years of age', 'age >= 18 and age <= 35', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope)
                VALUES ('rule_state_up_swami_vivekananda_yuva_sashaktikaran_4', 'sv_state_up_swami_vivekananda_yuva_sashaktikaran_v1', 'statutory', 'annual_family_income', '<=', '200000', 1, 'STATUTORY_CRITERIA', 'Annual family income must not exceed ₹2,00,000', 'annual_family_income <= 200000', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO benefits (id, scheme_version_id, benefit_type, amount_type, fixed_amount, min_amount, max_amount, percentage, frequency, description, verification_status)
                VALUES ('ben_state_up_swami_vivekananda_yuva_sashaktikaran_1', 'sv_state_up_swami_vivekananda_yuva_sashaktikaran_v1', 'IN_KIND', 'FIXED', NULL, NULL, NULL, NULL, 'ONE_TIME', 'Free Smartphone or Tablet device', 'STATUTORY_VERIFIED');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category)
                VALUES ('doc_state_up_swami_vivekananda_yuva_sashaktikaran_1', 'sv_state_up_swami_vivekananda_yuva_sashaktikaran_v1', 'College Enrollment Certificate / Student ID', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category)
                VALUES ('doc_state_up_swami_vivekananda_yuva_sashaktikaran_2', 'sv_state_up_swami_vivekananda_yuva_sashaktikaran_v1', 'Aadhaar Card', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category)
                VALUES ('doc_state_up_swami_vivekananda_yuva_sashaktikaran_3', 'sv_state_up_swami_vivekananda_yuva_sashaktikaran_v1', 'Uttar Pradesh Domicile Certificate', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category)
                VALUES ('doc_state_up_swami_vivekananda_yuva_sashaktikaran_4', 'sv_state_up_swami_vivekananda_yuva_sashaktikaran_v1', 'Previous Qualifying Marksheet', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT OR REPLACE INTO programme_discovery (
                programme_id, canonical_name, authority, ministry, department,
                jurisdiction, state_or_ut, programme_type, category,
                beneficiary_type, description, benefit_summary, application_route,
                official_url, currentness, source_status, eligibility_available,
                eligibility_status, is_certified, applicability, classification_type,
                is_welfare_scheme, is_commercial, is_administrative_service,
                canonical_scheme_id, description_status, provisional_summary,
                created_at, updated_at
            ) VALUES (
                'state_up_swami_vivekananda_yuva_sashaktikaran', 'Swami Vivekananda Yuva Sashaktikaran Yojana (Free Tablet/Smartphone)', 'Department of IT and Electronics, Government of Uttar Pradesh', 'Ministry of IT and Electronics, Government of Uttar Pradesh', 'DigiShakti Directorate',
                'STATE', 'Uttar Pradesh', 'SCHEME', 'Education & Skill',
                'student', 'Flagship digital empowerment initiative by Government of Uttar Pradesh under DigiShakti portal distributing free tablets and smartphones to youth enrolled in higher education, engineering, polytechnic, ITI, and skill development courses to access civic and educational resources.', 'Free smartphone or tablet device equipped with educational and civic welfare resources.', 'Direct institutional enrollment via university/college DigiShakti portal (https://digishakti.up.gov.in)',
                'https://digishakti.up.gov.in', 'ACTIVE', 'SOURCE_VERIFIED', 1,
                'ELIGIBILITY_READY', 1, 'CITIZEN', 'CITIZEN_WELFARE',
                1, 0, 0,
                'state_up_swami_vivekananda_yuva_sashaktikaran', 'OFFICIAL_VERIFIED', NULL,
                '2026-11-29 20:08:43', '2026-11-29 20:08:43'
            );
DELETE FROM unverified_programmes_archive WHERE programme_id = 'state_up_swami_vivekananda_yuva_sashaktikaran';
INSERT OR REPLACE INTO schemes (
                id, canonical_name, authority_id, category_id, scheme_level,
                programme_kind, status, is_active, current_version_number,
                popularity_score, created_at, updated_at, applicant_type,
                beneficiary_type, audience_type, lifecycle_status
            ) VALUES ('state_up_bc_sakhi_yojana', 'BC Sakhi Yojana (Banking Correspondent Sakhi)', 'auth_up_upsrlm', 'cat_livelihood', 'state', 'DIRECT_BENEFIT', 'ACTIVE', 1, 1, 95.0, '2026-11-29 20:08:43', '2026-11-29 20:08:43', 'CITIZEN', 'individual', 'INDIVIDUAL', 'ACTIVE');
INSERT OR REPLACE INTO scheme_versions (
                id, scheme_id, version_number, status, summary, description,
                application_url, source_url, applicant_type, beneficiary_type,
                verification_status
            ) VALUES ('sv_state_up_bc_sakhi_yojana_v1', 'state_up_bc_sakhi_yojana', 1, 'ACTIVE', 'Women livelihood and financial inclusion mission by Government of Uttar Pradesh deploying trained rural women as Banking Correspondent Sakhis to provide doorstep banking, subsidy disbursement, and pension delivery in rural Gram Panchayats with monthly stipends and transaction commissions.', 'Women livelihood and financial inclusion mission by Government of Uttar Pradesh deploying trained rural women as Banking Correspondent Sakhis to provide doorstep banking, subsidy disbursement, and pension delivery in rural Gram Panchayats with monthly stipends and transaction commissions.', 'https://srlm.up.gov.in', 'https://srlm.up.gov.in', 'individual', 'individual', 'STATUTORY_VERIFIED');
DELETE FROM eligibility_rules WHERE scheme_version_id = 'sv_state_up_bc_sakhi_yojana_v1';
DELETE FROM benefits WHERE scheme_version_id = 'sv_state_up_bc_sakhi_yojana_v1';
DELETE FROM document_requirements WHERE scheme_version_id = 'sv_state_up_bc_sakhi_yojana_v1';
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope)
                VALUES ('rule_state_up_bc_sakhi_yojana_1', 'sv_state_up_bc_sakhi_yojana_v1', 'statutory', 'gender', '==', 'FEMALE', 1, 'STATUTORY_CRITERIA', 'Candidate must be a female', 'gender == ''FEMALE''', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope)
                VALUES ('rule_state_up_bc_sakhi_yojana_2', 'sv_state_up_bc_sakhi_yojana_v1', 'statutory', 'state', '==', 'Uttar Pradesh', 1, 'STATUTORY_CRITERIA', 'Candidate must be a resident of the Gram Panchayat in Uttar Pradesh', 'state == ''Uttar Pradesh''', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope)
                VALUES ('rule_state_up_bc_sakhi_yojana_3', 'sv_state_up_bc_sakhi_yojana_v1', 'statutory', 'age', '>=', '18', 1, 'STATUTORY_CRITERIA', 'Candidate must be between 18 and 50 years of age', 'age >= 18 and age <= 50', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope)
                VALUES ('rule_state_up_bc_sakhi_yojana_4', 'sv_state_up_bc_sakhi_yojana_v1', 'statutory', 'education_level', '>=', '10th', 1, 'STATUTORY_CRITERIA', 'Candidate must have passed at least Class 10 (High School)', 'education_level >= 10', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO benefits (id, scheme_version_id, benefit_type, amount_type, fixed_amount, min_amount, max_amount, percentage, frequency, description, verification_status)
                VALUES ('ben_state_up_bc_sakhi_yojana_1', 'sv_state_up_bc_sakhi_yojana_v1', 'CASH_TRANSFER', 'FIXED', 4000.0, NULL, NULL, NULL, 'MONTHLY', 'Monthly stipend of ₹4,000 for 6 months plus banking transaction commission', 'STATUTORY_VERIFIED');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category)
                VALUES ('doc_state_up_bc_sakhi_yojana_1', 'sv_state_up_bc_sakhi_yojana_v1', 'Aadhaar Card', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category)
                VALUES ('doc_state_up_bc_sakhi_yojana_2', 'sv_state_up_bc_sakhi_yojana_v1', 'Class 10 Marksheet / Passing Certificate', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category)
                VALUES ('doc_state_up_bc_sakhi_yojana_3', 'sv_state_up_bc_sakhi_yojana_v1', 'Gram Panchayat Domicile Proof', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category)
                VALUES ('doc_state_up_bc_sakhi_yojana_4', 'sv_state_up_bc_sakhi_yojana_v1', 'Bank Account Details', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT OR REPLACE INTO programme_discovery (
                programme_id, canonical_name, authority, ministry, department,
                jurisdiction, state_or_ut, programme_type, category,
                beneficiary_type, description, benefit_summary, application_route,
                official_url, currentness, source_status, eligibility_available,
                eligibility_status, is_certified, applicability, classification_type,
                is_welfare_scheme, is_commercial, is_administrative_service,
                canonical_scheme_id, description_status, provisional_summary,
                created_at, updated_at
            ) VALUES (
                'state_up_bc_sakhi_yojana', 'BC Sakhi Yojana (Banking Correspondent Sakhi)', 'Uttar Pradesh State Rural Livelihoods Mission (UPSRLM)', 'Department of Rural Development, Government of Uttar Pradesh', 'UPSRLM',
                'STATE', 'Uttar Pradesh', 'SCHEME', 'Livelihood',
                'individual', 'Women livelihood and financial inclusion mission by Government of Uttar Pradesh deploying trained rural women as Banking Correspondent Sakhis to provide doorstep banking, subsidy disbursement, and pension delivery in rural Gram Panchayats with monthly stipends and transaction commissions.', '₹4,000 monthly stipend for first 6 months, ₹75,000 soft loan for banking equipment/micro-ATM, and ongoing transaction commissions.', 'Mobile App registration via UP BC Sakhi App / UPSRLM Gram Panchayat office',
                'https://srlm.up.gov.in', 'ACTIVE', 'SOURCE_VERIFIED', 1,
                'ELIGIBILITY_READY', 1, 'CITIZEN', 'CITIZEN_WELFARE',
                1, 0, 0,
                'state_up_bc_sakhi_yojana', 'OFFICIAL_VERIFIED', NULL,
                '2026-11-29 20:08:43', '2026-11-29 20:08:43'
            );
DELETE FROM unverified_programmes_archive WHERE programme_id = 'state_up_bc_sakhi_yojana';
INSERT OR REPLACE INTO schemes (
                id, canonical_name, authority_id, category_id, scheme_level,
                programme_kind, status, is_active, current_version_number,
                popularity_score, created_at, updated_at, applicant_type,
                beneficiary_type, audience_type, lifecycle_status
            ) VALUES ('state_up_uttar_pradesh_shadi_anudan_yojan', 'Uttar Pradesh Shadi Anudan Yojana', 'auth_up_social_welfare_department', 'cat_welfare', 'state', 'DIRECT_BENEFIT', 'ACTIVE', 1, 1, 95.0, '2026-11-29 20:08:43', '2026-11-29 20:08:43', 'CITIZEN', 'individual', 'INDIVIDUAL', 'ACTIVE');
INSERT OR REPLACE INTO scheme_versions (
                id, scheme_id, version_number, status, summary, description,
                application_url, source_url, applicant_type, beneficiary_type,
                verification_status
            ) VALUES ('sv_state_up_uttar_pradesh_shadi_anudan_yojan_v1', 'state_up_uttar_pradesh_shadi_anudan_yojan', 1, 'ACTIVE', 'Social assistance programme by Government of Uttar Pradesh providing a direct financial grant of ₹51,000 for the marriage of daughters belonging to economically weaker BPL families across SC, ST, OBC, Minority, and General categories.', 'Social assistance programme by Government of Uttar Pradesh providing a direct financial grant of ₹51,000 for the marriage of daughters belonging to economically weaker BPL families across SC, ST, OBC, Minority, and General categories.', 'https://shadianudan.upsdc.gov.in', 'https://shadianudan.upsdc.gov.in', 'individual', 'individual', 'STATUTORY_VERIFIED');
DELETE FROM eligibility_rules WHERE scheme_version_id = 'sv_state_up_uttar_pradesh_shadi_anudan_yojan_v1';
DELETE FROM benefits WHERE scheme_version_id = 'sv_state_up_uttar_pradesh_shadi_anudan_yojan_v1';
DELETE FROM document_requirements WHERE scheme_version_id = 'sv_state_up_uttar_pradesh_shadi_anudan_yojan_v1';
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope)
                VALUES ('rule_state_up_uttar_pradesh_shadi_anudan_yojan_1', 'sv_state_up_uttar_pradesh_shadi_anudan_yojan_v1', 'statutory', 'state', '==', 'Uttar Pradesh', 1, 'STATUTORY_CRITERIA', 'Family must be permanent residents of Uttar Pradesh', 'state == ''Uttar Pradesh''', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope)
                VALUES ('rule_state_up_uttar_pradesh_shadi_anudan_yojan_2', 'sv_state_up_uttar_pradesh_shadi_anudan_yojan_v1', 'statutory', 'daughter_age', '>=', '18', 1, 'STATUTORY_CRITERIA', 'Daughter must be at least 18 years old at the time of marriage', 'daughter_age >= 18', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO eligibility_rules (id, scheme_version_id, rule_group, fact_key, operator, expected_value, mandatory, reason_code, source_fragment, rule_expression, verification_status, scope, rule_scope)
                VALUES ('rule_state_up_uttar_pradesh_shadi_anudan_yojan_3', 'sv_state_up_uttar_pradesh_shadi_anudan_yojan_v1', 'statutory', 'annual_income', '<=', '56460', 1, 'STATUTORY_CRITERIA', 'Annual family income must not exceed ₹46,080 in rural areas or ₹56,460 in urban areas', 'annual_income <= 56460', 'STATUTORY_VERIFIED', 'applicant', 'applicant_eligibility');
INSERT INTO benefits (id, scheme_version_id, benefit_type, amount_type, fixed_amount, min_amount, max_amount, percentage, frequency, description, verification_status)
                VALUES ('ben_state_up_uttar_pradesh_shadi_anudan_yojan_1', 'sv_state_up_uttar_pradesh_shadi_anudan_yojan_v1', 'CASH_TRANSFER', 'FIXED', 51000.0, NULL, NULL, NULL, 'ONE_TIME', 'One-time marriage grant of ₹51,000 via DBT', 'STATUTORY_VERIFIED');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category)
                VALUES ('doc_state_up_uttar_pradesh_shadi_anudan_yojan_1', 'sv_state_up_uttar_pradesh_shadi_anudan_yojan_v1', 'Aadhaar Card of Daughter and Father/Guardian', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category)
                VALUES ('doc_state_up_uttar_pradesh_shadi_anudan_yojan_2', 'sv_state_up_uttar_pradesh_shadi_anudan_yojan_v1', 'Uttar Pradesh Domicile Certificate', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category)
                VALUES ('doc_state_up_uttar_pradesh_shadi_anudan_yojan_3', 'sv_state_up_uttar_pradesh_shadi_anudan_yojan_v1', 'Income Certificate', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category)
                VALUES ('doc_state_up_uttar_pradesh_shadi_anudan_yojan_4', 'sv_state_up_uttar_pradesh_shadi_anudan_yojan_v1', 'Marriage Card / Official Verification Proof', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT INTO document_requirements (id, scheme_version_id, document_type, is_mandatory, verification_status, requirement_stage, requirement_category)
                VALUES ('doc_state_up_uttar_pradesh_shadi_anudan_yojan_5', 'sv_state_up_uttar_pradesh_shadi_anudan_yojan_v1', 'Bank Account Details', 1, 'STATUTORY_VERIFIED', 'application_stage', 'mandatory');
INSERT OR REPLACE INTO programme_discovery (
                programme_id, canonical_name, authority, ministry, department,
                jurisdiction, state_or_ut, programme_type, category,
                beneficiary_type, description, benefit_summary, application_route,
                official_url, currentness, source_status, eligibility_available,
                eligibility_status, is_certified, applicability, classification_type,
                is_welfare_scheme, is_commercial, is_administrative_service,
                canonical_scheme_id, description_status, provisional_summary,
                created_at, updated_at
            ) VALUES (
                'state_up_uttar_pradesh_shadi_anudan_yojan', 'Uttar Pradesh Shadi Anudan Yojana', 'Social Welfare Department, Government of Uttar Pradesh', 'Ministry of Social Welfare, Government of Uttar Pradesh', 'Social Welfare Department',
                'STATE', 'Uttar Pradesh', 'SCHEME', 'Welfare',
                'individual', 'Social assistance programme by Government of Uttar Pradesh providing a direct financial grant of ₹51,000 for the marriage of daughters belonging to economically weaker BPL families across SC, ST, OBC, Minority, and General categories.', 'One-time direct financial grant of ₹51,000 transferred via DBT for daughter marriage.', 'Online via UP Shadi Anudan Portal (https://shadianudan.upsdc.gov.in)',
                'https://shadianudan.upsdc.gov.in', 'ACTIVE', 'SOURCE_VERIFIED', 1,
                'ELIGIBILITY_READY', 1, 'CITIZEN', 'CITIZEN_WELFARE',
                1, 0, 0,
                'state_up_uttar_pradesh_shadi_anudan_yojan', 'OFFICIAL_VERIFIED', NULL,
                '2026-11-29 20:08:43', '2026-11-29 20:08:43'
            );
DELETE FROM unverified_programmes_archive WHERE programme_id = 'state_up_uttar_pradesh_shadi_anudan_yojan';