import sqlite3
import json

UP_SCHEMES_DATA = [
    {
        "id": "state_up_uttar_pradesh_vridhavastha_pensi",
        "canonical_name": "Uttar Pradesh Vridhavastha Pension Yojana",
        "authority": "Social Welfare Department, Government of Uttar Pradesh",
        "ministry": "Ministry of Social Welfare, Government of Uttar Pradesh",
        "department": "Social Welfare Department",
        "jurisdiction": "STATE",
        "state_or_ut": "Uttar Pradesh",
        "category": "Pension",
        "programme_type": "PENSION",
        "beneficiary_type": "individual",
        "applicability": "CITIZEN",
        "official_url": "https://sspy-up.gov.in",
        "description": "Flagship social security pension scheme by Government of Uttar Pradesh providing direct monthly financial assistance of ₹1,000 (transferred quarterly via DBT) to senior citizens aged 60 years and above living below the poverty line in rural and urban areas.",
        "benefit_summary": "₹1,000 per month (₹3,000 quarterly) direct bank transfer into beneficiary account.",
        "application_route": "Online via Uttar Pradesh SSPY Portal (https://sspy-up.gov.in)",
        "rules": [
            ("age", ">=", "60", "Citizen must be 60 years of age or older", "age >= 60"),
            ("state", "==", "Uttar Pradesh", "Applicant must be a permanent resident of Uttar Pradesh", "state == 'Uttar Pradesh'"),
            ("annual_income", "<=", "56460", "Annual family income must not exceed ₹46,080 in rural areas or ₹56,460 in urban areas", "annual_income <= 56460"),
            ("has_other_pension", "==", "false", "Applicant must not be receiving any other government pension", "has_other_pension == false")
        ],
        "benefits": [
            ("CASH_TRANSFER", "FIXED", 1000.0, None, None, None, "MONTHLY", "Direct Benefit Transfer of ₹1,000 per month (disbursed quarterly as ₹3,000)")
        ],
        "documents": [
            ("Aadhaar Card", 1),
            ("Uttar Pradesh Domicile Certificate", 1),
            ("Income Certificate", 1),
            ("Age Proof (Aadhaar/Voter ID)", 1),
            ("Bank Account Passbook", 1)
        ]
    },
    {
        "id": "npi_wpup",
        "canonical_name": "Widow Pension - Uttar Pradesh (Pati Ki Mrityuoparant Nirashrit Mahila Pension)",
        "authority": "Department of Women and Child Development, Government of Uttar Pradesh",
        "ministry": "Ministry of Women Welfare, Government of Uttar Pradesh",
        "department": "Women Welfare Department",
        "jurisdiction": "STATE",
        "state_or_ut": "Uttar Pradesh",
        "category": "Pension",
        "programme_type": "PENSION",
        "beneficiary_type": "individual",
        "applicability": "CITIZEN",
        "official_url": "https://sspy-up.gov.in",
        "description": "Social security pension programme administered by Government of Uttar Pradesh granting ₹1,000 per month financial assistance via DBT to destitute widows aged 18 years and above residing in Uttar Pradesh whose annual family income is within poverty limits.",
        "benefit_summary": "₹1,000 per month direct benefit transfer (quarterly disbursement of ₹3,000).",
        "application_route": "Online via UP SSPY Portal (https://sspy-up.gov.in)",
        "rules": [
            ("gender", "==", "FEMALE", "Applicant must be female", "gender == 'FEMALE'"),
            ("marital_status", "==", "WIDOW", "Applicant must be a widow (husband deceased)", "marital_status == 'WIDOW'"),
            ("age", ">=", "18", "Applicant must be 18 years of age or older", "age >= 18"),
            ("state", "==", "Uttar Pradesh", "Applicant must be a resident of Uttar Pradesh", "state == 'Uttar Pradesh'"),
            ("annual_income", "<=", "200000", "Annual family income must not exceed ₹2,00,000", "annual_income <= 200000"),
            ("has_other_pension", "==", "false", "Applicant must not be receiving any other government pension", "has_other_pension == false")
        ],
        "benefits": [
            ("CASH_TRANSFER", "FIXED", 1000.0, None, None, None, "MONTHLY", "Direct monthly pension assistance of ₹1,000")
        ],
        "documents": [
            ("Death Certificate of Husband", 1),
            ("Aadhaar Card", 1),
            ("Uttar Pradesh Domicile Certificate", 1),
            ("Income Certificate", 1),
            ("Bank Account Passbook", 1)
        ]
    },
    {
        "id": "npi_mpss",
        "canonical_name": "Post-matric Scholarship Scheme - Uttar Pradesh",
        "authority": "Social Welfare / Backward Classes Welfare Department, Government of Uttar Pradesh",
        "ministry": "Social Welfare Department, Government of Uttar Pradesh",
        "department": "Scholarship Division",
        "jurisdiction": "STATE",
        "state_or_ut": "Uttar Pradesh",
        "category": "Scholarship",
        "programme_type": "SCHOLARSHIP",
        "beneficiary_type": "student",
        "applicability": "CITIZEN",
        "official_url": "https://scholarship.up.gov.in",
        "description": "State statutory educational assistance scheme by Government of Uttar Pradesh providing full tuition fee reimbursement and monthly maintenance allowances to students enrolled in post-matriculation courses (Class 11, 12, undergraduate, BTech, diploma, postgraduate) in recognized institutions.",
        "benefit_summary": "100% tuition fee reimbursement as approved by regulatory body plus monthly non-refundable maintenance allowance.",
        "application_route": "Online via UP Scholarship Portal (https://scholarship.up.gov.in)",
        "rules": [
            ("is_student", "==", "true", "Applicant must be an actively enrolled student", "is_student == true"),
            ("course_level", "in", "POST_MATRIC", "Must be enrolled in Class 11, 12, UG, BTech, Diploma, PG, or recognized professional course", "course_level in ['11', '12', 'UG', 'BTECH', 'DIPLOMA', 'PG']"),
            ("state", "==", "Uttar Pradesh", "Applicant must be a domicile of Uttar Pradesh", "state == 'Uttar Pradesh'"),
            ("annual_family_income", "<=", "250000", "Annual family income must not exceed ₹2.5 Lakh for SC/ST or ₹2 Lakh for General/OBC/Minority", "annual_family_income <= 250000")
        ],
        "benefits": [
            ("FEE_REIMBURSEMENT", "VARIABLE", None, 5000.0, 50000.0, None, "ANNUAL", "Full tuition fee reimbursement and maintenance allowance")
        ],
        "documents": [
            ("Aadhaar Card", 1),
            ("Uttar Pradesh Domicile Certificate", 1),
            ("College Admission / Fee Receipt", 1),
            ("Income Certificate", 1),
            ("Previous Year Marksheet", 1),
            ("Bank Account Details", 1)
        ]
    },
    {
        "id": "state_up_swami_vivekananda_yuva_sashaktikaran",
        "canonical_name": "Swami Vivekananda Yuva Sashaktikaran Yojana (Free Tablet/Smartphone)",
        "authority": "Department of IT and Electronics, Government of Uttar Pradesh",
        "ministry": "Ministry of IT and Electronics, Government of Uttar Pradesh",
        "department": "DigiShakti Directorate",
        "jurisdiction": "STATE",
        "state_or_ut": "Uttar Pradesh",
        "category": "Education & Skill",
        "programme_type": "SCHEME",
        "beneficiary_type": "student",
        "applicability": "CITIZEN",
        "official_url": "https://digishakti.up.gov.in",
        "description": "Flagship digital empowerment initiative by Government of Uttar Pradesh under DigiShakti portal distributing free tablets and smartphones to youth enrolled in higher education, engineering, polytechnic, ITI, and skill development courses to access civic and educational resources.",
        "benefit_summary": "Free smartphone or tablet device equipped with educational and civic welfare resources.",
        "application_route": "Direct institutional enrollment via university/college DigiShakti portal (https://digishakti.up.gov.in)",
        "rules": [
            ("is_student", "==", "true", "Applicant must be currently enrolled in higher education / technical / skill course", "is_student == true"),
            ("state", "==", "Uttar Pradesh", "Applicant must be a permanent resident of Uttar Pradesh", "state == 'Uttar Pradesh'"),
            ("age", ">=", "18", "Applicant must be between 18 and 35 years of age", "age >= 18 and age <= 35"),
            ("annual_family_income", "<=", "200000", "Annual family income must not exceed ₹2,00,000", "annual_family_income <= 200000")
        ],
        "benefits": [
            ("IN_KIND", "FIXED", None, None, None, None, "ONE_TIME", "Free Smartphone or Tablet device")
        ],
        "documents": [
            ("College Enrollment Certificate / Student ID", 1),
            ("Aadhaar Card", 1),
            ("Uttar Pradesh Domicile Certificate", 1),
            ("Previous Qualifying Marksheet", 1)
        ]
    },
    {
        "id": "state_up_bc_sakhi_yojana",
        "canonical_name": "BC Sakhi Yojana (Banking Correspondent Sakhi)",
        "authority": "Uttar Pradesh State Rural Livelihoods Mission (UPSRLM)",
        "ministry": "Department of Rural Development, Government of Uttar Pradesh",
        "department": "UPSRLM",
        "jurisdiction": "STATE",
        "state_or_ut": "Uttar Pradesh",
        "category": "Livelihood",
        "programme_type": "SCHEME",
        "beneficiary_type": "individual",
        "applicability": "CITIZEN",
        "official_url": "https://srlm.up.gov.in",
        "description": "Women livelihood and financial inclusion mission by Government of Uttar Pradesh deploying trained rural women as Banking Correspondent Sakhis to provide doorstep banking, subsidy disbursement, and pension delivery in rural Gram Panchayats with monthly stipends and transaction commissions.",
        "benefit_summary": "₹4,000 monthly stipend for first 6 months, ₹75,000 soft loan for banking equipment/micro-ATM, and ongoing transaction commissions.",
        "application_route": "Mobile App registration via UP BC Sakhi App / UPSRLM Gram Panchayat office",
        "rules": [
            ("gender", "==", "FEMALE", "Candidate must be a female", "gender == 'FEMALE'"),
            ("state", "==", "Uttar Pradesh", "Candidate must be a resident of the Gram Panchayat in Uttar Pradesh", "state == 'Uttar Pradesh'"),
            ("age", ">=", "18", "Candidate must be between 18 and 50 years of age", "age >= 18 and age <= 50"),
            ("education_level", ">=", "10th", "Candidate must have passed at least Class 10 (High School)", "education_level >= 10")
        ],
        "benefits": [
            ("CASH_TRANSFER", "FIXED", 4000.0, None, None, None, "MONTHLY", "Monthly stipend of ₹4,000 for 6 months plus banking transaction commission")
        ],
        "documents": [
            ("Aadhaar Card", 1),
            ("Class 10 Marksheet / Passing Certificate", 1),
            ("Gram Panchayat Domicile Proof", 1),
            ("Bank Account Details", 1)
        ]
    },
    {
        "id": "state_up_uttar_pradesh_shadi_anudan_yojan",
        "canonical_name": "Uttar Pradesh Shadi Anudan Yojana",
        "authority": "Social Welfare Department, Government of Uttar Pradesh",
        "ministry": "Ministry of Social Welfare, Government of Uttar Pradesh",
        "department": "Social Welfare Department",
        "jurisdiction": "STATE",
        "state_or_ut": "Uttar Pradesh",
        "category": "Welfare",
        "programme_type": "SCHEME",
        "beneficiary_type": "individual",
        "applicability": "CITIZEN",
        "official_url": "https://shadianudan.upsdc.gov.in",
        "description": "Individual daughter marriage financial grant by Government of Uttar Pradesh Social Welfare Department providing a direct financial grant of ₹20,000 via DBT for the marriage of daughters belonging to economically weaker BPL families across SC, ST, OBC, Minority, and General categories.",
        "benefit_summary": "One-time direct financial grant of ₹20,000 transferred via DBT for daughter marriage (up to 2 daughters per family).",
        "application_route": "Online via UP Shadi Anudan Portal (https://shadianudan.upsdc.gov.in)",
        "rules": [
            ("state", "==", "Uttar Pradesh", "Family must be permanent residents of Uttar Pradesh", "state == 'Uttar Pradesh'"),
            ("daughter_age", ">=", "18", "Daughter must be at least 18 years old at the time of marriage", "daughter_age >= 18"),
            ("annual_income", "<=", "56460", "Annual family income must not exceed ₹46,080 in rural areas or ₹56,460 in urban areas", "annual_income <= 56460")
        ],
        "benefits": [
            ("CASH_TRANSFER", "FIXED", 20000.0, None, None, None, "ONE_TIME", "One-time marriage grant of ₹20,000 via DBT")
        ],
        "documents": [
            ("Aadhaar Card of Daughter and Father/Guardian", 1),
            ("Uttar Pradesh Domicile Certificate", 1),
            ("Income Certificate", 1),
            ("Marriage Card / Official Verification Proof", 1),
            ("Bank Account Details", 1)
        ]
    }
]

print("Loaded UP schemes specification:", len(UP_SCHEMES_DATA))
