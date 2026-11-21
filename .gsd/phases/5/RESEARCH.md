# Phase 5: Deep Data Quality Forensic Scan

**Audit Status:** Completed  
**Inspection Mode:** Strictly READ-ONLY Forensic Inspection  
**Audit Targets:** `data/civix.db` and `d1/civix_d1.db`  
- `programme_discovery`: 5,742 records  
- `schemes`: 135 records (`scheme_versions`: 178 records)  
- `eligibility_rules`: 447 records  
- `benefits`: 161 records  
- `document_requirements`: 492 records  
**Verification Date:** 2026-11-20  

---

## Executive Summary

An exhaustive, read-only forensic scan was executed across all 5,742 records in `programme_discovery` and all 135 records in `schemes` (including child tables `scheme_versions`, `eligibility_rules`, `benefits`, and `document_requirements`). The audit evaluated HTML tag/entity contamination, encoding/mojibake issues, description integrity, boilerplate/placeholder distribution, JSON column validity, Slate.js AST leaks, legacy NaN representations, URL syntax, and slug formatting.

### Key Findings at a Glance
1. **Raw HTML Tags & Entity Remnants:** **0** instances detected across all text columns. The prior sanitization pass stripped all `<p>`, `<div>`, `<br>`, `<span>`, `<a>`, `<h1>`..`<h6>`, `<ul>`, `<li>` tags and unescaped all entities (`&amp;`, `&quot;`, `&nbsp;`, `&#39;`, `&lt;`, `&gt;`).
2. **Invalid Unicode & Mojibake:** **0** instances of unprintable control characters, corrupted UTF-8 byte sequences, or `\ufffd` replacement characters detected.
3. **Empty or Blank Descriptions:**
   - `programme_discovery`: **0** blank descriptions (5,742/5,742 populated).
   - `schemes`: **1 scheme** (`pm_jeevan_jyoti_bima_v2`) resolves to a NULL description due to an orphaned pointer (`schemes.current_version_number = 45`, while `scheme_versions` only contains versions 1–44).
4. **Severe Description Duplication & Boilerplate:**
   - `programme_discovery` contains only **255 unique descriptions** across 5,742 rows.
   - **3,691 schemes (64.28%)** share the exact boilerplate string:  
     `"Deterministic official eligibility criteria, AST, benefit, route, and document package compiled; awaiting human certification."`
   - **604 schemes (10.52%)** share:  
     `"Official government scheme under Government of India. Full details, eligibility criteria, and application procedure are available via the official portal."`
   - Overall, **over 87% of discovery records** possess templated or synthetic descriptions rather than unique program summaries.
   - In `scheme_versions`, **160 out of 178 records (89.9%)** contain generic boilerplate (e.g., `"This program is managed by <Department>. Please visit the official portal for the latest details."`).
5. **JSON Column Validation:**
   - `programme_discovery.aliases`: 5,742/5,742 valid JSON (0 failures).
   - `programme_discovery.source_records`: 5,742/5,742 valid JSON (0 failures).
   - `programme_discovery.lineage`: 5,742/5,742 valid JSON (0 failures).
   - `eligibility_rules.expected_value`: **9 invalid JSON records detected** (bare unquoted string literals violating JSON specification).
6. **Slate.js AST Remnants:** **0** AST remnants detected in active tables (raw AST is confined to snapshot storage `myscheme_details.db`).
7. **Legacy pandas NaN Representations:** **0** remaining instances of `"['nan']"`, `"NaN"`, or `"[nan]"`.
8. **URL Syntax Validity:** **100% valid** `http://` or `https://` URLs across all 5,742 discovery URLs and 178 scheme version URLs; 0 malformed or JavaScript schemes.
9. **Slug Conformance:** **100% conforming** to `^[a-z0-9_-]+$` across both `programme_discovery.programme_id` and `schemes.id`.

---

## 1. Raw HTML Tags & Entity Remnants Audit

### 1.1 Methodology & Regex Patterns
Text columns scanned across all tables:
- `programme_discovery`: `canonical_name`, `description`, `benefit_summary`, `authority`, `ministry`, `department`, `application_route`
- `schemes`: `canonical_name`
- `scheme_versions`: `summary`, `description`, `application_url`, `source_url`, `review_notes`
- `benefits`: `description`, `formula`, `prerequisite_condition`
- `document_requirements`: `document_type`, `conditional_rule`, `alternatives`
- `eligibility_rules`: `rule_expression`, `source_fragment`

Regex Patterns Applied:
- HTML Tags: `r'<\/?(?:p|div|br|span|a|h[1-6]|ul|ol|li|table|tr|td|th|b|i|strong|em|font|img|hr|tbody|thead|small|sub|sup|center)[^>]*>'` and `r'<[a-zA-Z\/][^>]*>'`
- HTML Entities: `r'&(?:[a-zA-Z]{2,10}|#\d{1,6}|#x[a-fA-F0-9]{1,6});'`

### 1.2 SQL Verification Query
```sql
SELECT 
    'programme_discovery' AS table_name,
    SUM(CASE WHEN description REGEXP '<[^>]+>' THEN 1 ELSE 0 END) AS html_tags_in_desc,
    SUM(CASE WHEN description REGEXP '&[a-zA-Z0-9#]+;' THEN 1 ELSE 0 END) AS entities_in_desc,
    SUM(CASE WHEN benefit_summary REGEXP '<[^>]+>' THEN 1 ELSE 0 END) AS html_tags_in_benefit,
    SUM(CASE WHEN benefit_summary REGEXP '&[a-zA-Z0-9#]+;' THEN 1 ELSE 0 END) AS entities_in_benefit
FROM programme_discovery;
```

### 1.3 Empirical Results
| Table Name | Column | Total Rows Scanned | HTML Tag Matches | HTML Entity Matches | Status |
|:---|:---|:---:|:---:|:---:|:---:|
| `programme_discovery` | `canonical_name` | 5,742 | 0 | 0 | Clean |
| `programme_discovery` | `description` | 5,742 | 0 | 0 | Clean |
| `programme_discovery` | `benefit_summary` | 5,742 | 0 | 0 | Clean |
| `programme_discovery` | `authority` | 5,742 | 0 | 0 | Clean |
| `programme_discovery` | `application_route` | 5,742 | 0 | 0 | Clean |
| `schemes` | `canonical_name` | 135 | 0 | 0 | Clean |
| `scheme_versions` | `summary` | 178 | 0 | 0 | Clean |
| `scheme_versions` | `description` | 178 | 0 | 0 | Clean |
| `benefits` | `description` | 161 | 0 | 0 | Clean |
| `document_requirements` | `document_type` | 492 | 0 | 0 | Clean |
| `eligibility_rules` | `source_fragment` | 447 | 0 | 0 | Clean |

---

## 2. Unicode, Mojibake & Corrupted Encodings

### 2.1 Inspection Criteria
- Scanned for Unicode replacement characters (`\ufffd`).
- Scanned for common Latin-1/UTF-8 mojibake fragments (`â€™`, `â€œ`, `â€`, `Ã©`, `Ã `, `Ã¢`, `Â`, `â€“`, `â€”`, `Ã¯`).
- Scanned for unprintable ASCII control characters (`ord(c) < 32`, excluding valid whitespace `\t`, `\n`, `\r`).

### 2.2 Empirical Findings
- Total Corrupted Rows: **0**.
- Currency formatting: Valid Unicode characters such as the Indian Rupee symbol (`₹` / `\u20b9`) and en-dashes (`–` / `\u2013`) are cleanly encoded in UTF-8 without byte truncation or double-encoding artifacts.

---

## 3. Description Completeness, Duplication & Placeholders

### 3.1 Empty or Blank Descriptions
- **SQL Query:**
  ```sql
  SELECT count(*) FROM programme_discovery WHERE description IS NULL OR trim(description) = '';
  ```
  - **Result:** **0** empty descriptions out of 5,742 records.
- **`schemes` table join inspection:**
  ```sql
  SELECT s.id, s.current_version_number, sv.description
  FROM schemes s
  LEFT JOIN scheme_versions sv ON sv.scheme_id = s.id AND sv.version_number = s.current_version_number
  WHERE sv.description IS NULL;
  ```
  - **Result:** **1 scheme flagged**:  
    `Scheme ID: pm_jeevan_jyoti_bima_v2` (`current_version_number = 45`).  
    - **Defect Analysis:** In `schemes`, `pm_jeevan_jyoti_bima_v2` specifies `current_version_number = 45`. However, `scheme_versions` contains versions 1 through 44. Version 45 was never inserted into `scheme_versions`, causing the join on `current_version_number` to yield `NULL` for `summary`, `description`, and `source_url`.

### 3.2 Duplicated Descriptions in `programme_discovery`
Out of 5,742 discovery records, there are only **255 distinct description strings**. Over **91.1% of records** share just 20 templated strings:

| Count | % of DB | Shared Description Text | Classification |
|:---:|:---:|:---|:---|
| **3,691** | 64.28% | `Deterministic official eligibility criteria, AST, benefit, route, and document package compiled; awaiting human certification.` | Pipeline Compilation Placeholder |
| **604** | 10.52% | `Official government scheme under Government of India. Full details, eligibility criteria, and application procedure are available via the official portal.` | Generic Union Boilerplate |
| **249** | 4.34% | `Scheme incentives apply exclusively to corporate bodies or commercial employers...` | Employer Exclusion Template |
| **169** | 2.94% | `Deterministic official citizen eligibility criteria, AST, benefit, route, and document package compiled; awaiting human certification.` | Pipeline Compilation Variant |
| **135** | 2.35% | `Scheme applies strictly to non-governmental organisations, trusts, or educational institutions...` | Institutional Exclusion Template |
| **103** | 1.79% | `Review packet complete; awaiting authentic human governance review...` | Governance Queue Placeholder |
| **56** | 0.98% | `Official government scheme under Ministry of Education. Full details, eligibility criteria, and application procedure are available via the official portal.` | Ministry Boilerplate |
| **47** | 0.82% | `Target beneficiaries are registered institutions / corporate bodies / local bodies, not individual citizens...` | Institutional Exclusion Template |
| **177** | 3.08% | State-level boilerplates (`Official government scheme under Government of <State>...` across Uttarakhand, Gujarat, Haryana, Goa, Rajasthan, Bihar, MP) | State Scraping Boilerplate |

### 3.3 Boilerplate & Placeholder Distribution
- `"deterministic"`: **3,860 occurrences** across `description` and `benefit_summary` in `programme_discovery`.
- `"component of parent"`: **35 occurrences** (linked to `governance_status = 'COMPONENT_OF_PARENT_SCHEME'`).
- `"statutory funding charter"`: **11 occurrences**.
- `"please visit the official portal"`: **160 occurrences** across 178 versions in `scheme_versions` (89.89%).
- `"lorem ipsum"`, `"test scheme"`, `"dummy"`, `"sample description"`: **0 occurrences**.

---

## 4. JSON Column Integrity Audit (100% Validation via `json.loads`)

Every row containing JSON text in `programme_discovery` and `eligibility_rules` was evaluated using Python's standard library `json.loads`.

### 4.1 Empirical Validation Results
| Table Name | Column Name | Total Rows | Valid JSON | Null / Blank | Invalid JSON | Invalid Row IDs |
|:---|:---|:---:|:---:|:---:|:---:|:---|
| `programme_discovery` | `aliases` | 5,742 | 5,742 | 0 | **0** | None |
| `programme_discovery` | `source_records` | 5,742 | 5,742 | 0 | **0** | None |
| `programme_discovery` | `lineage` | 5,742 | 5,742 | 0 | **0** | None |
| `eligibility_rules` | `expected_value` | 447 | 438 | 0 | **9** | See Section 4.2 |

### 4.2 Forensic Inventory of 9 Malformed JSON Rows in `eligibility_rules`
The following 9 rows in `eligibility_rules` contain bare string literals without double quotes, which fail RFC 8259 JSON parsing:

| Rule ID | Scheme Version ID | `fact_key` | Operator | Stored `expected_value` | Parse Error |
|:---|:---|:---|:---:|:---|:---|
| `rule-dbtbharat_central_schemes_pradhan_m-r01-5f7056` | `...pradhan_mantri_ujjwala_yojana-v1` | `person.gender` | `eq` | `female` | `Expecting value: char 0` |
| `rule-dbtbharat_central_schemes_pm_street-r01-c62763` | `...pm_svanidhi-v1` | `occupation.type` | `eq` | `street_vendor` | `Expecting value: char 0` |
| `rule-pmay_home_loan-r01-77d379` | `pmay_home_loan-v1` | `location.area_type` | `eq` | `urban` | `Expecting value: char 0` |
| `rule-dbtbharat_central_schemes_indira_ga-r03-838c64` | `...ignwps-v1` | `person.marital_status` | `eq` | `widowed` | `Expecting value: char 0` |
| `rule-dbtbharat_central_schemes_begum_haz-r01-48867d` | `...begum_hazrat_mahal...-v1` | `person.gender` | `eq` | `female` | `Expecting value: char 0` |
| `rule-dbtbharat_central_schemes_p_g_indir-r01-a2b2bc` | `...single_girl_child-v1` | `person.gender` | `eq` | `female` | `Expecting value: char 0` |
| `rule-dbtbharat_central_schemes_pragati_s-r01-729b75` | `...pragati_scholarship...-v1` | `person.gender` | `eq` | `female` | `Expecting value: char 0` |
| `rule-dbtbharat_central_schemes_swachh_bh-r01-bc1787` | `...swachh_bharat_mission_urban-v1` | `location.area_type` | `eq` | `urban` | `Expecting value: char 0` |
| `rule-dbtbharat_central_schemes_deen_daya-r01-abe6bf` | `...deen_dayal_upadhyay...-v1` | `location.area_type` | `eq` | `rural` | `Expecting value: char 0` |

*Root Cause:* When string enumeration rules were seeded for single categorical equality comparisons, the strings were stored unquoted rather than JSON-encoded as `'"female"'`, `'"urban"'`, etc.

---

## 5. Slate.js AST, Legacy pandas NaN & URL/Slug Audits

### 5.1 Slate.js AST Leak Inspection
- Regex: `r'\[\s*\{\s*["\']type["\']\s*:\s*.*["\']children["\']\s*:'`
- Matches in `programme_discovery`: **0**
- Matches in `schemes` & `scheme_versions`: **0**
- Note: Slate.js AST strings are strictly confined to the raw crawler backup database (`data/snapshots/myscheme_details.db`, table `myscheme_snapshots`, column `raw_json`).

### 5.2 Legacy pandas NaN Representations
- Evaluated against `r'^(?:\[\s*[\'"]nan[\'"]\s*\]|\[\s*nan\s*\]|NaN|nan|null)$'`
- Matches in `programme_discovery`: **0**
- Matches in `schemes` & `scheme_versions`: **0**
- Matches in `eligibility_rules`: **0** (the previous 315 invalid `['nan']` string arrays were cleanly eliminated in prior migration).

### 5.3 URL Validity Audit
- Columns scanned: `programme_discovery.official_url` (5,742 rows), `scheme_versions.source_url` (178 rows), `scheme_versions.application_url` (178 rows).
- Validation criteria: Parsed via `urllib.parse.urlparse`, checked for `http`/`https` scheme, non-empty host, absence of whitespace, and absence of `javascript:` protocol.
- Malformed URLs: **0**.
- 100% of non-null URLs point to valid HTTPS/HTTP government domains (e.g., `myscheme.gov.in`, `dbtbharat.gov.in`, `nha.gov.in`, `onlinesbi.sbi`).

### 5.4 Slug Format Conformance
- Format requirement: `^[a-z0-9_-]+$`
- `programme_discovery.programme_id`: **5,742 / 5,742 (100%) conforming**. 0 violations.
- `schemes.id`: **135 / 135 (100%) conforming**. 0 violations.

---

## Forensic Recommendations for Phase 5 Data Quality Remediation
1. **Quote 9 Bare Strings in `eligibility_rules.expected_value`:** Update the 9 affected rows to wrap string values in valid JSON double quotes (e.g., `UPDATE eligibility_rules SET expected_value = '"female"' WHERE id = 'rule-dbtbharat_central_schemes_pradhan_m-r01-5f7056'`).
2. **Repair Orphaned Version Pointer in `schemes`:** For `pm_jeevan_jyoti_bima_v2`, update `current_version_number` from `45` to `44` to restore referential integrity with `scheme_versions`.
3. **Targeted Description Enrichment:** Replace the 3,691 identical `"Deterministic official eligibility criteria..."` placeholder descriptions in `programme_discovery` with verified summaries extracted from the source snapshots in `myscheme_snapshots`.
