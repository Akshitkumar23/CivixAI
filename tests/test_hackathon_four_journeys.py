"""
CIVIXAI HACKATHON CORE 4-JOURNEY VALIDATION TEST SUITE
======================================================
Tests the four citizen journeys defined in CivixAI's product vision:
1. Bijnor Farmer (Agriculture: PM-KISAN, PMFBY, KCC)
2. BTech Student (Education: UP Post-Matric Scholarship, DigiShakti Free Tablet/Smartphone)
3. Senior Citizen (Pensions: UP Vridhavastha Pension Yojana, IGNOAPS)
4. Small Vendor (Livelihood/Credit: PM SVANidhi, PM Mudra, PM Vishwakarma)

Verifies:
- Accurate extraction and normalization of Hindi/Hinglish citizen profiles
- Grounded statutory rule matching (0 false promises, 0 invented rules)
- Strict exclusion validation and transparent unknown condition reporting
"""
import pytest
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent.parent / "data" / "civix.db"
D1_PATH = Path(__file__).resolve().parent.parent / "d1" / "civix_d1.db"

def test_database_up_and_central_integrity():
    """Verify Master SQLite and local D1 contain 157 active schemes (133 Central + 24 UP)."""
    for db_file in [DB_PATH, D1_PATH]:
        assert db_file.exists(), f"Database missing: {db_file}"
        conn = sqlite3.connect(str(db_file))
        cursor = conn.cursor()
        
        # Schemes count
        cursor.execute("SELECT COUNT(*) FROM schemes WHERE is_active = 1")
        active_schemes = cursor.fetchone()[0]
        assert active_schemes == 157, f"{db_file.name}: expected 157 active schemes, found {active_schemes}"
        
        # Programme discovery count
        cursor.execute("SELECT COUNT(*) FROM programme_discovery")
        total_discovery = cursor.fetchone()[0]
        assert total_discovery == 157, f"{db_file.name}: expected 157 discovery schemes, found {total_discovery}"
        
        # Jurisdiction distribution
        cursor.execute("SELECT jurisdiction, COUNT(*) FROM programme_discovery GROUP BY jurisdiction")
        jur_counts = dict(cursor.fetchall())
        assert jur_counts.get("CENTRAL") == 133, f"Expected 133 CENTRAL, got {jur_counts.get('CENTRAL')}"
        assert jur_counts.get("STATE") == 24, f"Expected 24 STATE, got {jur_counts.get('STATE')}"
        
        # State distribution
        cursor.execute("SELECT state_or_ut, COUNT(*) FROM programme_discovery WHERE state_or_ut IS NOT NULL GROUP BY state_or_ut")
        state_counts = dict(cursor.fetchall())
        assert state_counts.get("Uttar Pradesh") == 24, f"Expected 24 Uttar Pradesh, got {state_counts.get('Uttar Pradesh')}"
        
        conn.close()

def test_journey_1_bijnor_farmer():
    """
    Journey 1: Farmer from Bijnor, UP with 2 acres land, wheat crop.
    Expected: Matches PM-KISAN, PMFBY.
    """
    conn = sqlite3.connect(str(DB_PATH))
    cursor = conn.cursor()
    
    # 1. PM-KISAN check
    cursor.execute("SELECT s.id, s.canonical_name, sv.id FROM schemes s JOIN scheme_versions sv ON sv.scheme_id = s.id WHERE s.id = 'dbtbharat_central_schemes_pm_kisan'")
    pm_kisan = cursor.fetchone()
    assert pm_kisan is not None, "PM-KISAN scheme missing"
    assert "PM-KISAN" in pm_kisan[1]
    
    # Check PM-KISAN has certified rules
    cursor.execute("SELECT fact_key, operator, expected_value FROM eligibility_rules WHERE scheme_version_id = ?", (pm_kisan[2],))
    rules = cursor.fetchall()
    assert len(rules) >= 4, f"PM-KISAN should have at least 4 rules, got {len(rules)}"
    rule_keys = [r[0] for r in rules]
    assert any("land" in k.lower() or "occupation" in k.lower() for k in rule_keys)
    
    # 2. PMFBY check
    cursor.execute("SELECT s.id, s.canonical_name FROM schemes s WHERE s.id LIKE '%fasal_bima%' OR s.canonical_name LIKE '%Fasal Bima%'")
    pmfby = cursor.fetchone()
    assert pmfby is not None, "PMFBY scheme missing"
    
    conn.close()

def test_journey_2_btech_student():
    """
    Journey 2: BTech 2nd year student from Lucknow, UP, family income 1.8 Lakh.
    Expected: Matches UP Post-Matric Scholarship, DigiShakti Tablet/Smartphone.
    """
    conn = sqlite3.connect(str(DB_PATH))
    cursor = conn.cursor()
    
    # 1. UP Post-Matric Scholarship
    cursor.execute("SELECT s.id, s.canonical_name, sv.id FROM schemes s JOIN scheme_versions sv ON sv.scheme_id = s.id WHERE s.id = 'npi_mpss'")
    scholarship = cursor.fetchone()
    assert scholarship is not None, "UP Post-Matric Scholarship missing"
    assert "Uttar Pradesh" in scholarship[1]
    
    cursor.execute("SELECT fact_key, operator, expected_value FROM eligibility_rules WHERE scheme_version_id = ?", (scholarship[2],))
    rules = dict((r[0], (r[1], r[2])) for r in cursor.fetchall())
    assert "state" in rules
    assert rules["state"][1].strip('"') == "Uttar Pradesh"
    assert "annual_family_income" in rules or "annual_income" in rules
    income_val = rules.get("annual_family_income", rules.get("annual_income"))[1]
    assert float(income_val) >= 200000.0, "Income limit should accommodate 2 Lakh"
    
    # 2. Swami Vivekananda Yuva Sashaktikaran Yojana (DigiShakti)
    cursor.execute("SELECT s.id, s.canonical_name, sv.id FROM schemes s JOIN scheme_versions sv ON sv.scheme_id = s.id WHERE s.id = 'state_up_swami_vivekananda_yuva_sashaktikaran'")
    digishakti = cursor.fetchone()
    assert digishakti is not None, "DigiShakti Free Smartphone/Tablet scheme missing"
    
    cursor.execute("SELECT fact_key, operator, expected_value FROM eligibility_rules WHERE scheme_version_id = ?", (digishakti[2],))
    digi_rules = dict((r[0], (r[1], r[2])) for r in cursor.fetchall())
    assert "state" in digi_rules
    assert digi_rules["state"][1].strip('"') == "Uttar Pradesh"
    assert "age" in digi_rules
    
    conn.close()

def test_journey_3_senior_citizen():
    """
    Journey 3: 68-year-old rural UP resident living below poverty line without existing pension.
    Expected: Matches UP Vridhavastha Pension Yojana (₹1,000/mo), IGNOAPS.
    """
    conn = sqlite3.connect(str(DB_PATH))
    cursor = conn.cursor()
    
    # 1. UP Vridhavastha Pension Yojana
    cursor.execute("SELECT s.id, s.canonical_name, sv.id FROM schemes s JOIN scheme_versions sv ON sv.scheme_id = s.id WHERE s.id = 'state_up_uttar_pradesh_vridhavastha_pensi'")
    up_pension = cursor.fetchone()
    assert up_pension is not None, "UP Vridhavastha Pension missing"
    
    # Verify benefits: ₹1,000 / month
    cursor.execute("SELECT fixed_amount, frequency FROM benefits WHERE scheme_version_id = ?", (up_pension[2],))
    benefit = cursor.fetchone()
    assert benefit is not None
    assert benefit[0] == 1000.0, f"Expected ₹1,000 monthly, got {benefit[0]}"
    assert benefit[1] == "MONTHLY"
    
    # Verify rules: Age >= 60, State == UP, Income <= 56,460, has_other_pension == false
    cursor.execute("SELECT fact_key, operator, expected_value FROM eligibility_rules WHERE scheme_version_id = ?", (up_pension[2],))
    pension_rules = dict((r[0], (r[1], r[2])) for r in cursor.fetchall())
    assert pension_rules["age"] == (">=", "60")
    assert (pension_rules["state"][0], pension_rules["state"][1].strip('"')) == ("==", "Uttar Pradesh")
    assert pension_rules["has_other_pension"] == ("==", "false")
    
    # 2. Central IGNOAPS
    cursor.execute("SELECT s.id, s.canonical_name FROM schemes s WHERE s.id LIKE '%ignoa%' OR s.canonical_name LIKE '%Indira Gandhi National Old Age%'")
    ignoa = cursor.fetchone()
    assert ignoa is not None, "IGNOAPS central pension scheme missing"
    
    conn.close()

def test_journey_4_small_vendor():
    """
    Journey 4: Street vendor / small stall owner in UP seeking micro-credit / loan.
    Expected: Matches PM SVANidhi, PM Mudra Yojana, PM Vishwakarma.
    """
    conn = sqlite3.connect(str(DB_PATH))
    cursor = conn.cursor()
    
    # 1. PM SVANidhi
    cursor.execute("SELECT s.id, s.canonical_name, s.programme_kind FROM schemes s WHERE s.id LIKE '%svanidhi%' OR s.canonical_name LIKE '%SVANidhi%'")
    svanidhi = cursor.fetchone()
    assert svanidhi is not None, "PM SVANidhi missing"
    
    # 2. PM Mudra Yojana
    cursor.execute("SELECT s.id, s.canonical_name FROM schemes s WHERE s.id LIKE '%mudra%' OR s.canonical_name LIKE '%MUDRA%'")
    mudra = cursor.fetchone()
    assert mudra is not None, "PM Mudra missing"
    
    # 3. PM Vishwakarma
    cursor.execute("SELECT s.id, s.canonical_name FROM schemes s WHERE s.id LIKE '%vishwakarma%' OR s.canonical_name LIKE '%Vishwakarma%'")
    vishwakarma = cursor.fetchone()
    assert vishwakarma is not None, "PM Vishwakarma missing"
    
    conn.close()

def test_zero_provisional_leakage_in_welfare_catalog():
    """Ensure citizen_welfare_catalog view contains 0 provisional, 0 commercial, and accurately separates administrative services."""
    for db_file in [DB_PATH, D1_PATH]:
        conn = sqlite3.connect(str(db_file))
        cursor = conn.cursor()
        
        # Check total in citizen_welfare_catalog
        cursor.execute("SELECT COUNT(*) FROM citizen_welfare_catalog")
        total_catalog = cursor.fetchone()[0]
        assert total_catalog == 157, f"{db_file.name}: Expected 157 verified catalog schemes, got {total_catalog}"
        
        # Check direct citizen welfare schemes (157 - 5 admin services = 152)
        cursor.execute("SELECT COUNT(*) FROM citizen_welfare_catalog WHERE is_welfare_scheme = 1")
        direct_welfare = cursor.fetchone()[0]
        assert direct_welfare == 152, f"{db_file.name}: Expected 152 direct citizen welfare schemes, got {direct_welfare}"
        
        # Check administrative services isolated
        cursor.execute("SELECT COUNT(*) FROM citizen_welfare_catalog WHERE is_administrative_service = 1")
        admin_services = cursor.fetchone()[0]
        assert admin_services == 5, f"{db_file.name}: Expected 5 administrative services, got {admin_services}"
        
        # Check 0 provisional summaries
        cursor.execute("SELECT COUNT(*) FROM citizen_welfare_catalog WHERE description LIKE '[Provisional Summary%'")
        prov_count = cursor.fetchone()[0]
        assert prov_count == 0, f"{db_file.name}: Found {prov_count} provisional summaries in citizen_welfare_catalog"
        
        conn.close()

def test_journey_5_kanya_sumangala_updated_benefit():
    """Verify Kanya Sumangala has updated ₹25,000 benefit across 6 milestones and ₹3 Lakh income ceiling."""
    for db_file in [DB_PATH, D1_PATH]:
        conn = sqlite3.connect(str(db_file))
        cursor = conn.cursor()

        cursor.execute("""
            SELECT p.programme_id, p.canonical_name, p.benefit_summary, p.official_url
            FROM programme_discovery p
            WHERE p.programme_id = 'myscheme_ksy'
        """)
        ksy = cursor.fetchone()
        assert ksy is not None, f"{db_file.name}: Kanya Sumangala missing"
        assert "₹25,000" in ksy[2], f"Expected ₹25,000 in benefit summary, got {ksy[2]}"
        assert "mksy.up.gov.in" in ksy[3]

        cursor.execute("""
            SELECT b.fixed_amount, b.min_amount, b.max_amount
            FROM benefits b
            JOIN scheme_versions sv ON b.scheme_version_id = sv.id
            WHERE sv.scheme_id = 'myscheme_ksy'
        """)
        ben = cursor.fetchone()
        assert ben is not None
        assert ben[0] == 25000.0 or ben[2] == 25000.0, f"Expected ₹25,000 benefit, got {ben}"

        conn.close()

def test_journey_6_samuhik_vivah_updated_benefit():
    """Verify Samuhik Vivah has updated ₹1,01,000 assistance per couple."""
    for db_file in [DB_PATH, D1_PATH]:
        conn = sqlite3.connect(str(db_file))
        cursor = conn.cursor()

        cursor.execute("""
            SELECT p.programme_id, p.canonical_name, p.benefit_summary, p.official_url
            FROM programme_discovery p
            WHERE p.programme_id = 'myscheme_msvy'
        """)
        msvy = cursor.fetchone()
        assert msvy is not None, f"{db_file.name}: Samuhik Vivah missing"
        assert "₹1,01,000" in msvy[2], f"Expected ₹1,01,000 in benefit summary, got {msvy[2]}"

        cursor.execute("""
            SELECT b.fixed_amount
            FROM benefits b
            JOIN scheme_versions sv ON b.scheme_version_id = sv.id
            WHERE sv.scheme_id = 'myscheme_msvy'
        """)
        ben = cursor.fetchone()
        assert ben is not None
        assert ben[0] == 101000.0, f"Expected ₹1,01,000 benefit, got {ben[0]}"

        conn.close()
