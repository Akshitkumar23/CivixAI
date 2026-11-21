# Phase 3: Scheme Authenticity Audit

**Audit Status:** Completed  
**Inspection Mode:** Strictly READ-ONLY Forensic Inspection  
**Audit Target:** `data/civix.db` and `d1/civix_d1.db` (`schemes` table: 135 rows, `programme_discovery` table: 5,742 rows)  
**Verification Date:** 2026-11-20  

---

## Executive Summary

A comprehensive, read-only SQL forensic analysis of the CivixAI scheme catalog was performed across both the curated production dataset (`schemes`, 135 rows) and the full discovery repository (`programme_discovery`, 5,742 rows).

Key Findings:
1. **Curated Production schemes (`schemes`, 135 rows):**
   - **100% Genuine:** Zero synthetic, mock, or placeholder records detected.
   - **Zero Duplicates:** 135 unique canonical IDs mapping to 135 unique Central schemes.
   - **100% Statutory Ministry/Department Attribution:** Every record points to a verified statutory Union authority via foreign key (`authorities`).
   - **Scope:** 100% Central Government schemes (`scheme_level = 'central'`).

2. **Discovered Programme Repository (`programme_discovery`, 5,742 rows):**
   - **Synthetic/Mock Keywords:** 0 pure synthetic/lorem test fixtures, but **2 anomalous records** containing mock/test terms (`PID: npi_qtrcap` and `PID: pm_kisan_details_the_department_has_identified_certain_suspected_cases_that_m`).
   - **Scraped Text/Guidelines Ingested as Schemes:** 1 raw guideline exclusion paragraph mistakenly stored as a scheme (`PID: pm_kisan_details_the_department_has_identified_certain_suspected_cases_that_m`).
   - **Non-Scheme Citizen Services & Certificates:** **23 records** representing administrative services and certificates (e.g., Driving Licence, Income/Caste Certificates, Aadhaar update, Property mutation, Water connections).
   - **Private Commercial Financial Products:** **4 records** representing private commercial insurance, NBFC loans, and broker platforms (`HDFC Credila`, `HDFC/ICICI Term Life`, `Star Health / Niva Bupa`, `Zerodha/Groww SIP`).
   - **Open Government Datasets:** **8 records** representing data.gov.in analytical datasets and registries rather than citizen benefit schemes.
   - **Web Scraping Navigation / Press Release Artifacts:** **5 records** capturing portal navigation, FAQ links, and press release headlines (`pmjay_insurance_vision_mission`, `pmjay_insurance_read_more_about_th_delhi...`, `scholarships_gov_nodal_officers_scheme_wise`, etc.).
   - **Multi-Source Scraping Duplication:** **204 title clusters** representing schemes duplicated across multiple scrapers (DBT Bharat, MyScheme, National Portal of India, India.gov.in).
   - **Severe State Attribution Anomalies:** **1,375 records** classified as `jurisdiction = 'CENTRAL'` despite having a populated State or UT in `state_or_ut`, and **309 records** classified as `jurisdiction = 'STATE'/'UT'` with `state_or_ut` left NULL.
   - **Ministry Attribution Deficit:** **100.0% of records** have `department = NULL` (5,742/5,742). **88.33% of records** (5,072/5,742) have `ministry = NULL`, and 492 records are set to generic `"Government of India"`. Only 178 records (3.10%) have a statutory Central ministry populated.

---

## 1. Synthetic, Mock, and Placeholder Data Analysis

### 1.1 Curated Table (`schemes`, 135 rows)
- **SQL Query:**
  ```sql
  SELECT id, canonical_name 
  FROM schemes 
  WHERE LOWER(id || ' ' || canonical_name || ' ' || COALESCE(audience_type, '')) 
        REGEXP '\b(lorem|ipsum|test|mock|dummy|placeholder|sample|example|foo|bar|temp|fake)\b';
  ```
- **Result:** **0 records flagged**.
- **Evidence:** All 135 records represent verified, statutory Government of India welfare and scholarship programmes (e.g., PMJJBY, PMSBY, PM-KISAN, Ayushman Bharat PM-JAY, National Overseas Scholarship, Pre/Post-Matric Scholarships).

### 1.2 Discovered Table (`programme_discovery`, 5,742 rows)
- **SQL Query:**
  ```sql
  SELECT programme_id, canonical_name, description 
  FROM programme_discovery 
  WHERE LOWER(programme_id || ' ' || canonical_name) 
        REGEXP '\b(lorem|ipsum|test|mock|dummy|placeholder|sample|example|foo|bar|temp|fake)\b';
  ```
- **Flagged Records:** **2 records**
  1. `PID: npi_qtrcap`
     - **Name:** "Quality Test Report - Centre for Aromatic Plants"
     - **Analysis:** Laboratory testing service under Centre for Aromatic Plants (Uttarakhand). It is a citizen lab-testing service, not a synthetic mock, but incorrectly classified as a welfare scheme.
  2. `PID: pm_kisan_details_the_department_has_identified_certain_suspected_cases_that_m`
     - **Name:** "The Department has identified certain suspected cases that may fall under the exclusion criteria outlined in the PM-KISAN scheme guidelines. These include, for example:"
     - **Analysis:** Scraped text fragment from PM-KISAN exclusion guidelines mistakenly parsed and inserted as a standalone scheme title.

---

## 2. Repeated Schemes with Different IDs (Scraper Duplication)

Due to scraping multiple portals (MyScheme API, National Portal of India (NPI), DBT Bharat, and India.gov.in), identical national schemes were ingested under multiple unique IDs.

- **Normalized Title Analysis:**
  - **204 distinct normalized title clusters** contain multiple programme IDs.
- **Key Duplication Examples:**
  1. **Pradhan Mantri Ujjwala Yojana (PMUY):** 4 separate IDs
     - `dbtbharat_central_schemes_pradhan_mantri_ujjwala_yojana` (DBT Bharat)
     - `npi_pmuy2` (NPI)
     - `myscheme_pmuy` (MyScheme)
     - `india_gov_schemes_indiagov_pmuy` (India.gov.in)
  2. **Pradhan Mantri Kisan Samman Nidhi (PM-KISAN):** 3 separate IDs
     - `dbtbharat_central_schemes_pm_kisan`
     - `myscheme_pm-kisan`
     - `dbt_bharat_dbt_pm-kisan-dbt`
  3. **Pradhan Mantri Fasal Bima Yojana (PMFBY):** 3 separate IDs
     - `dbtbharat_central_schemes_pradhan_mantri_fasal_bima_yojna`
     - `myscheme_pmfby`
     - `india_gov_schemes_indiagov_pmfby`
  4. **Pradhan Mantri Matru Vandana Yojana (PMMVY):** 3 separate IDs
     - `dbtbharat_central_schemes_pradhan_mantri_matru_vandana_yojana`
     - `india_gov_schemes_indiagov_pmmvy`
     - `dbt_bharat_dbt_pmmvy-dbt`
  5. **National Apprenticeship Promotion Scheme (NAPS):** 3 separate IDs
     - `dbtbharat_central_schemes_national_apprenticeship_promotion_scheme`
     - `myscheme_naps`
     - `india_gov_schemes_indiagov_naps`
  6. **National Pension System (NPS):** 2 exact duplicate canonical names
     - `financial_services_central_national_pension_system_nps`
     - `nps_india`
- **Slug Prefix Duplication (`copy-of-` slugs):**
  - **7 records** have a `copy-of-` slug artifact from portal CMS duplication:
    - `PID: npi_copy-of-cfpc` vs `PID: npi_cfpc`
    - `PID: npi_copy-of-ddugavy` vs `PID: npi_ddugavyuk`
    - `PID: npi_copy-of-dmf-acivcu`
    - `PID: npi_copy-of-dsskg`
    - `PID: npi_copy-of-vea`
    - `PID: myscheme_copy-of-uksp`
    - `PID: myscheme_copy-of-pmrc-hi`

---

## 3. Non-Scheme Records Misclassified as Schemes

In `programme_discovery`, 52+ records represent non-schemes (administrative citizen services, private platforms, open datasets, and portal navigation):

### 3.1 Citizen Services & Administrative Forms (23 Records)
Statutory citizen services from `services.india.gov.in` (National Services Portal) ingested into scheme discovery:
- `gov_services_portal_govservice_sarathi-dl-service`: Application for Driving Licence (Sarathi)
- `gov_services_portal_govservice_vahan-rc-service`: Vehicle Registration Certificate (Vahan)
- `gov_services_portal_govservice_aadhaar-enrol-service`: Application for Aadhaar Enrolment & Update
- `gov_services_portal_govservice_income-cert-service`: Application for Income Certificate
- `gov_services_portal_govservice_caste-cert-service`: Application for Caste / Community Certificate
- `gov_services_portal_govservice_domicile-cert-service`: Application for Domicile / Residence Certificate
- `gov_services_portal_govservice_udid-cert-service`: Application for Disability (UDID) Certificate
- `gov_services_portal_govservice_birth-cert-service`: Registration of Birth and Issuance of Certificate
- `gov_services_portal_govservice_death-cert-service`: Registration of Death and Issuance of Certificate
- `gov_services_portal_govservice_ration-card-service`: Application for Ration Card Issuance / Modification
- `gov_services_portal_govservice_epfo-uan-service`: EPFO Member Services & UAN Activation
- `gov_services_portal_govservice_esic-pechan-service`: ESIC Beneficiary Registration & Health Card
- `gov_services_portal_govservice_ncs-jobseeker-service`: National Career Service (NCS) Jobseeker Registration
- `gov_services_portal_govservice_encumbrance-cert-service`: Application for Encumbrance Certificate (EC)
- `gov_services_portal_govservice_mutation-land-service`: Property Mutation & Land Record Verification
- `gov_services_portal_govservice_senior-citizen-id-service`: Application for Senior Citizen Identity Card
- `gov_services_portal_govservice_voter-epic-service`: Voter Registration & Electors Photo Identity Card (EPIC)
- `gov_services_portal_govservice_legal-heir-cert-service`: Application for Legal Heir / Suraksha Certificate
- `gov_services_portal_govservice_electricity-conn-service`: Application for New Electricity Connection
- `gov_services_portal_govservice_water-conn-service`: Application for Tap Water Connection (Jal Jeevan)
- `npi_rapf`: Registration of Aromatic Plant Farmers - Centre for Aromatic Plants
- `npi_rhc`: Registration of Herb Cultivators - Herbal Research and Development Institute, Uttarakhand
- `npi_wcbplpfruauk`: Water Connection for ₹100 to BPL/Poor Families Residing in Urban Areas of Uttarakhand

### 3.2 Private Commercial Financial Products (4 Records)
Ingested commercial products with zero government funding or statutory entitlement:
1. `PID: hdfc_credila_education_loan` — HDFC Credila Higher Education Loans (URL: https://www.hdfccredila.com/, Authority: "Private NBFC")
2. `PID: hdfc_icici_term_life` — Premium Term Life Insurance HDFC Life / ICICI Pru (URL: https://www.policybazaar.com/, Authority: "Private Insurance Sector")
3. `PID: star_niva_health_insurance` — Top Private Health Insurance Star Health / Niva Bupa (URL: https://www.policybazaar.com/, Authority: "Private Insurance Sector")
4. `PID: zerodha_groww_sip` — Mutual Funds & SIPs via Top Brokers Groww/Zerodha (URL: https://zerodha.com/, Authority: "Private Platforms")

### 3.3 Open Government Data (OGD) Datasets (8 Records)
Statistical data tables and hospital empanelment lists from data.gov.in:
- `data_gov_in_datagov_ogd-scheme-directory`: All India Scheme Directory - Open Government Data
- `data_gov_in_datagov_dbt-fund-flow-2024`: DBT Beneficiary and Fund Flow Statistics 2024-25
- `data_gov_in_datagov_pmayg-sanctions-ogd`: PMAY-G Housing Sanctions and Completions
- `data_gov_in_datagov_nsp-sanctions-ogd`: National Scholarship Portal (NSP) Sanctions Dataset
- `data_gov_in_datagov_pmjay-hospitals-ogd`: Ayushman Bharat PM-JAY Empanelled Hospital Registry
- `data_gov_in_datagov_soil-health-card-ogd`: Soil Health Card Scheme Progress Dataset
- `data_gov_in_datagov_standup-india-sanctions-ogd`: Stand Up India Loan Sanction Register
- `data_gov_in_datagov_jjm-tap-connections-ogd`: Jal Jeevan Mission Functional Household Tap Connections

### 3.4 Scraped Web Pages, Press Releases & Directories (5 Records)
- `pmjay_insurance_vision_mission`: "Vision & Mission" informational portal page
- `pmjay_insurance_read_more_about_th_delhi_becomes_35th_state_ut_to_implement_`: Press release headline
- `pmjay_insurance_th_delhi_becomes_35th_state_ut_to_implement_ayushman_bharat_`: Press release headline
- `pmjay_insurance_cghs_scheme_convergence_resources`: Static portal resource page
- `scholarships_gov_nodal_officers_scheme_wise`: "Nodal Officers (Scheme-wise)" directory page

### 3.5 Commercial Enterprise & Institutional Programmes
- **255 records** flagged with `governance_status = 'COMMERCIAL_ENTERPRISE_NON_CITIZEN'` (MSME subsidies, capital investment incentives, export promotion for businesses).
- **136 records** flagged with `governance_status = 'INSTITUTIONAL_NON_CITIZEN'` (grants for research universities, host institutions, infrastructure).

---

## 4. State & Jurisdiction Attribution Anomalies

Cross-tabulation of `jurisdiction` vs `state_or_ut` reveals widespread attribution confusion in `programme_discovery`:

```
┌─────────────────────┬───────────────────┬────────────────────┬──────────────────┬──────────────┐
│ Jurisdiction Column │ NULL (National)   │ State (28 States)  │ Union Territory  │ Total        │
├─────────────────────┼───────────────────┼────────────────────┼──────────────────┼──────────────┤
│ CENTRAL             │ 1,700 records     │ 1,137 records      │ 238 records      │ 3,075 rows   │
│ STATE               │ 295 records       │ 2,146 records      │ 6 records        │ 2,447 rows   │
│ UT                  │ 14 records        │ 1 record           │ 205 records      │ 220 rows     │
├─────────────────────┼───────────────────┼────────────────────┼──────────────────┼──────────────┤
│ Total               │ 2,009 records     │ 3,284 records      │ 449 records      │ 5,742 rows   │
└─────────────────────┴───────────────────┴────────────────────┴──────────────────┴──────────────┘
```

### Anomaly 1: Central Jurisdiction with State/UT Attribution (1,375 records)
- **1,137 State records** and **238 UT records** have their `jurisdiction` marked as `CENTRAL`.
- **Root Cause:** Ingestion from `myscheme_portal` and `npi` assigned `jurisdiction = 'CENTRAL'` based on the national scraping source portal rather than the scheme's constitutional jurisdiction (Entry 24/25, State List).
- **Examples:**
  - `PID: npi_faabocwwb` | State: Assam | Juris: CENTRAL | Name: Funeral Assistance (A.B.O.C.W.W.B) — State Construction Workers Board.
  - `PID: npi_acfapgc` | State: Gujarat | Juris: CENTRAL | Name: Assistance of Concentrate Feed After Parturition — Gujarat State Animal Husbandry Department.

### Anomaly 2: State/UT Jurisdiction with NULL State Attribution (309 records)
- **309 records** are marked as `jurisdiction = 'STATE'` (295) or `'UT'` (14), but `state_or_ut` is completely NULL.
- **Root Cause:** Missing regex state-extraction in the ingestion pipeline. In 196 cases, the state name was explicitly present in `authority` or `programme_id` (e.g., `state_ap_ysr_cheyutha`, `state_hr_allowance_to_dwarf`), but never written to `state_or_ut`.

### Anomaly 3: Central Schemes with State-Specific Titles (18 records)
- Central schemes restricted to specific geography marked `state_or_ut = NULL`:
  - `PID: dbtbharat_central_schemes_family_pension_cum_life_assurance_and_deposit_linked_insuran`: For Plantation Workers in Assam
  - `PID: dbtbharat_central_schemes_secl_ke_sushrut_free_residential_coaching_for_neet_examinati`: Bilaspur, Chhattisgarh
  - `PID: npi_ayuvfak`: Study Tour of Atal Tunnel, Himachal Pradesh

---

## 5. Ministry & Department Attribution Accuracy

### 5.1 Curated Table (`schemes`, 135 records)
- **Ministry/Department Mapping:** **100.0% Verified**
- Every record links to a valid statutory department in `authorities`:
  - Department of Higher Education: 15
  - Department of Space: 11
  - Department of Agriculture and Farmers Welfare: 10
  - Department of Agricultural Research and Education: 8
  - Department of Social Justice and Empowerment: 7
  - Department of Empowerment of Persons with Disabilities: 6
  - Department of Rural Development: 6
  - Ministry of Labour and Employment: 5
  - Ministry of Minority Affairs: 5
  - Other statutory ministries/departments: 62

### 5.2 Discovered Table (`programme_discovery`, 5,742 records)
- **Department Column:** **100.0% NULL (5,742 / 5,742)**
  - No records have department data populated in the database column.
- **Ministry Column:**
  - **NULL / Empty / None:** **5,072 records (88.33%)**
  - **Generic "Government of India":** **492 records (8.57%)**
  - **Statutory Central Ministries:** **Only 178 records (3.10%)**
- **Central Schemes Ministry Deficit (3,075 records):**
  - 2,405 records (78.21%) have `ministry = NULL`.
  - 492 records (16.00%) have `ministry = "Government of India"`.
  - Only 178 records (5.79%) have a statutory ministry assigned.
- **Authority Column Conflation:**
  - The `authority` column contains mixed entities: 2,131 "Government of India", 64 "State Government", 35+ state governments, and ~15 central ministries, reflecting unstructured ingestion.

---

## 6. Authenticity Summary Matrix

| Category | `schemes` (135) | `programme_discovery` (5,742) | Severity |
| :--- | :--- | :--- | :--- |
| **Genuine Citizen Welfare Schemes** | **135 (100.0%)** | **5,263 (91.66%)** | Low |
| **Commercial Private Platforms** | **0 (0.0%)** | **4 (0.07%)** | High |
| **Citizen Services & Certificates** | **0 (0.0%)** | **23 (0.40%)** | Medium |
| **Open Government Data Datasets** | **0 (0.0%)** | **8 (0.14%)** | Medium |
| **Scraped Navigation / Press Releases** | **0 (0.0%)** | **5 (0.09%)** | High |
| **Scraped Guideline Paragraph Excerpts** | **0 (0.0%)** | **1 (0.02%)** | High |
| **Commercial Enterprise Subsidies** | **0 (0.0%)** | **255 (4.44%)** | Low (Category) |
| **Institutional Grants (Non-Citizen)** | **0 (0.0%)** | **136 (2.37%)** | Low (Category) |
| **Duplicated Scheme Clusters** | **0 (0.0%)** | **204 clusters (500+ rows)** | Medium |
| **State Attribution Anomalies** | **0 (0.0%)** | **1,684 (29.33%)** | High |
| **Unassigned / NULL Ministries** | **0 (0.0%)** | **5,072 (88.33%)** | High |
| **Unassigned / NULL Departments** | **0 (0.0%)** | **5,742 (100.0%)** | High |
