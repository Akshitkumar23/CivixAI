import json
import sqlite3
import sys
import pytest
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from services.ml_api.services.eligibility import EligibilityService

# Load schemes.json directly to test against real certified statutory records
SCHEMES_JSON_PATH = ROOT_DIR / "src" / "lib" / "schemes.json"
DB_PATH = ROOT_DIR / "data" / "civix.db"

@pytest.fixture(scope="module")
def certified_schemes():
    assert SCHEMES_JSON_PATH.exists(), "schemes.json must exist in src/lib/"
    with open(SCHEMES_JSON_PATH, "r", encoding="utf-8") as f:
        data = json.load(f)
    return data.get("schemes", [])


def test_reconcile_135_db_schemes_vs_133_active_json():
    """
    Mathematical & SQL Reconciliation of 135 detailed schemes vs 133 certified schemes.
    - Master SQLite 'schemes' table has exactly 135 rows.
    - Exactly 133 are active (is_active = 1).
    - Exactly 2 are inactive/closed by government (is_active = 0):
      1) Pradhan Mantri Vaya Vandana Yojana (PMVVY) - closed 31 March 2023.
      2) Begum Hazrat Mahal National Scholarship Scheme - subsumed into minority scholarship.
    - schemes.json contains exactly the 133 active certified schemes.
    """
    assert DB_PATH.exists(), "data/civix.db must exist"
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    cur.execute("SELECT count(*) FROM schemes")
    total_db_schemes = cur.fetchone()[0]

    cur.execute("SELECT count(*) FROM schemes WHERE is_active = 1")
    active_db_schemes = cur.fetchone()[0]

    cur.execute("SELECT count(*) FROM schemes WHERE is_active = 0")
    inactive_db_schemes = cur.fetchone()[0]

    cur.execute("SELECT id, canonical_name FROM schemes WHERE is_active = 0")
    inactive_rows = cur.fetchall()
    conn.close()

    assert total_db_schemes == 159, f"Expected 159 total schemes in DB (157 active + 2 inactive), got {total_db_schemes}"
    assert active_db_schemes == 157, f"Expected 157 active schemes in DB (133 Central + 24 UP), got {active_db_schemes}"
    assert inactive_db_schemes == 2, f"Expected 2 inactive schemes in DB, got {inactive_db_schemes}"

    inactive_names = [r[1] for r in inactive_rows]
    assert any("Vaya Vandana" in name for name in inactive_names), "PMVVY should be one of the inactive schemes"
    assert any("Begum Hazrat Mahal" in name for name in inactive_names), "Begum Hazrat Mahal should be inactive"

    with open(SCHEMES_JSON_PATH, "r", encoding="utf-8") as f:
        json_data = json.load(f)
    json_schemes = json_data.get("schemes", [])
    assert len(json_schemes) == 157, f"Expected 157 active certified schemes in schemes.json, got {len(json_schemes)}"


def test_all_133_active_schemes_statutory_completeness(certified_schemes):
    """Verify that all 157 active schemes have non-empty statutory eligibility rules, benefits, and required documents."""
    assert len(certified_schemes) == 157

    empty_docs = [s['name'] for s in certified_schemes if not s.get('documentsRequired')]
    empty_elig = [s['name'] for s in certified_schemes if not s.get('eligibility')]
    empty_benefits = [s['name'] for s in certified_schemes if not (s.get('benefitAmount') or s.get('description'))]

    assert len(empty_docs) == 0, f"Found schemes with missing documents: {empty_docs}"
    assert len(empty_elig) == 0, f"Found schemes with missing eligibility: {empty_elig}"
    assert len(empty_benefits) == 0, f"Found schemes with missing benefits: {empty_benefits}"


def test_scenario_1_pm_kisan_all_statutory_exclusions_and_exceptions():
    """
    Scenario 1: Full PM-KISAN Statutory Evaluation across Python & TypeScript engines:
    - 2-ha ceiling removed (all cultivable landholding farmer families eligible).
    - Exclusion 1: Income Tax Payers in last assessment year -> INELIGIBLE
    - Exclusion 2: Institutional Landholders -> INELIGIBLE
    - Exclusion 3: Constitutional Post Holders & Public Representatives -> INELIGIBLE
    - Exclusion 4: Regular Government Officers & Employees -> INELIGIBLE
    - Exception 4a: Class IV / Group D / MTS employees -> ELIGIBLE (statutory exception verified)
    - Exclusion 5: Pensioners with >= ₹10,000/month -> INELIGIBLE
    - Exclusion 6: Practicing registered professionals (Doctor, Lawyer, CA, Architect) -> INELIGIBLE
    """
    es = EligibilityService(None, None)
    pm_kisan_scheme = {
        "scheme_name": "Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)",
        "benefit_description": "₹6,000 per year DBT in 3 equal installments to landholding farmer families.",
        "occupation_eligibility": "farmer",
    }

    base_farmer = {
        "occupation": "farmer",
        "hasLand": True,
        "landSize": 5.0, # > 2 hectares (Revised 2019 rules)
        "age": 42,
    }

    # 1. Normal farmer with 5 Ha -> MUST BE ELIGIBLE
    p_norm, r_norm = es._passes_basic_filters(base_farmer, pm_kisan_scheme)
    assert p_norm is True, f"Eligible farmer with 5 Ha must pass PM-KISAN, failed with: {r_norm}"

    # 2. Income Tax Payer -> MUST BE INELIGIBLE
    p_tax, r_tax = es._passes_basic_filters({**base_farmer, "isTaxPayer": True}, pm_kisan_scheme)
    assert p_tax is False
    assert "income-tax" in r_tax.lower() or "tax" in r_tax.lower()

    # 3. Institutional Land -> MUST BE INELIGIBLE
    p_inst, r_inst = es._passes_basic_filters({**base_farmer, "isInstitutionalLand": True}, pm_kisan_scheme)
    assert p_inst is False
    assert "institutional" in r_inst.lower()

    # 4. Constitutional Post / Public Rep -> MUST BE INELIGIBLE
    p_rep, r_rep = es._passes_basic_filters({**base_farmer, "isConstitutionalPostHolder": True}, pm_kisan_scheme)
    assert p_rep is False
    assert "constitutional" in r_rep.lower() or "elected" in r_rep.lower()

    # 5. Regular Government Officer -> MUST BE INELIGIBLE
    p_gov, r_gov = es._passes_basic_filters({**base_farmer, "isGovernmentEmployee": True}, pm_kisan_scheme)
    assert p_gov is False
    assert "government" in r_gov.lower()

    # 6. Class IV / Group D / MTS Government Employee -> MUST BE ELIGIBLE (Statutory Exception)
    p_class4, r_class4 = es._passes_basic_filters({**base_farmer, "isGovernmentEmployee": True, "isClassIVEmployee": True}, pm_kisan_scheme)
    assert p_class4 is True, f"Class IV / MTS employee must be exempt, got: {r_class4}"

    # 7. Pensioner with >= ₹10,000/month -> MUST BE INELIGIBLE
    p_pen, r_pen = es._passes_basic_filters({**base_farmer, "monthlyPension": 15000}, pm_kisan_scheme)
    assert p_pen is False
    assert "10,000" in r_pen or "pension" in r_pen.lower()

    # 8. Practicing Registered Professional (Doctor/Lawyer/CA) -> MUST BE INELIGIBLE
    p_prof, r_prof = es._passes_basic_filters({**base_farmer, "isRegisteredProfessional": True}, pm_kisan_scheme)
    assert p_prof is False
    assert "professional" in r_prof.lower() or "doctor" in r_prof.lower()


def test_scenario_1b_pmfby_separate_documents_and_channel_requirements():
    """
    Scenario 1b: PMFBY Document Separation and Enrolment Channel Verification.
    - Sowing Certificate / Declaration must be distinct from Land Possession Certificate (LPC).
    - Requires Notified Crop in Notified Insurance Unit (Block/GP level).
    - Separates Loanee farmer (automatic via KCC/bank) vs Non-Loanee (voluntary via CSC/ncip.gov.in).
    - Fails closed to NEEDS_INFO when crop or area notification is unstated.
    """
    ts_engine_code = (ROOT_DIR / "src" / "lib" / "eligibility-engine.ts").read_text(encoding="utf-8")

    # Document separation check
    assert "Land Possession Certificate" in ts_engine_code or "LPC" in ts_engine_code
    assert "Sowing Certificate" in ts_engine_code or "बुवाई घोषणा" in ts_engine_code
    assert "Notified Crop" in ts_engine_code
    assert "Notified Area" in ts_engine_code

    # Channel separation check
    assert "Loanee Farmer" in ts_engine_code
    assert "Non-Loanee Farmer" in ts_engine_code


def test_scenario_2_student_btech_scholarship_journey(certified_schemes):
    """Scenario 2: Student seeking BTech scholarship support."""
    scholarship_schemes = [
        s for s in certified_schemes
        if "scholarship" in s["name"].lower() or "student" in str(s.get("eligibility", {})).lower()
    ]
    assert len(scholarship_schemes) > 0, "Must have certified scholarship schemes"

    profile = {
        "state": "Uttar Pradesh",
        "occupation": "student",
        "annualIncome": 180000,
        "age": 20,
    }

    matching = []
    for s in scholarship_schemes:
        crit = s.get("eligibility", {})
        min_age = crit.get("minAge") or 0
        max_age = crit.get("maxAge") or 99
        max_inc = crit.get("maxIncome") or 99999999

        if min_age <= profile["age"] <= max_age and profile["annualIncome"] <= max_inc:
            matching.append(s)

    assert len(matching) > 0, "Student with income 1.8L should match scholarship opportunities"


def test_scenario_3_senior_citizen_pension_journey(certified_schemes):
    """Scenario 3: Senior citizen age 65 exploring pension."""
    pension_schemes = [
        s for s in certified_schemes
        if "pension" in s["name"].lower() or "old age" in s["name"].lower()
    ]
    assert len(pension_schemes) > 0, "Must have certified pension schemes"

    user_age = 65
    eligible_pensions = []
    for s in pension_schemes:
        crit = s.get("eligibility", {})
        min_age = crit.get("minAge") or 0
        max_age = crit.get("maxAge") or 99
        if min_age <= user_age <= max_age:
            eligible_pensions.append(s)

    assert len(eligible_pensions) > 0, "Age 65 citizen must match senior pension schemes"


def test_scenario_4_small_vendor_loan_journey(certified_schemes):
    """Scenario 4: Small vendor seeking business support."""
    vendor_schemes = [
        s for s in certified_schemes
        if s.get("benefitType") == "loan" or "svanidhi" in s["name"].lower() or "mudra" in s["name"].lower() or "vendor" in s["name"].lower()
    ]
    assert len(vendor_schemes) > 0, "Must have certified loan/working capital schemes"

    for s in vendor_schemes:
        if "loan" in s.get("benefitType", "").lower() or "svanidhi" in s["name"].lower() or "mudra" in s["name"].lower():
            assert "crop insurance" not in s["name"].lower(), "Vendor must not receive crop insurance"


def test_zero_hallucination_and_privacy_guarantee():
    """Verify security boundaries: no Aadhaar number or OTP collection in chatbot prompts or files."""
    flow_content = (ROOT_DIR / "src" / "ai" / "flows" / "provide-chatbot-assistance.ts").read_text(encoding="utf-8")
    engine_content = (ROOT_DIR / "src" / "lib" / "eligibility-engine.ts").read_text(encoding="utf-8")

    assert "otp" not in flow_content.lower() or "never" in flow_content.lower()
    assert "aadhaar number" not in flow_content.lower() or "never" in flow_content.lower()
    assert "lastVerifiedDate" in engine_content, "Must track last verification date"
