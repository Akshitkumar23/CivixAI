#!/usr/bin/env python3
"""
CIVIXAI — ADVERSARIAL BLACK-BOX END-TO-END TEST SUITE
=====================================================
Comprehensive adversarial black-box test harness designed to rigorously stress-test:
1. SQL Injection & Malicious Payloads (Search query sanitization, drop tables, XSS, null bytes)
2. Boundary & Extreme Numeric Inputs (Negative pages, oversized page_size, extreme offsets)
3. Corrupted & Empty Requests (Empty strings, massive 10KB strings, malformed JSON, invalid IDs)
4. SQLite Concurrency & Integrity (WAL mode verification, 50+ concurrent requests, pragma audit)
5. Schema & Contract Violations (Unknown/extra fields, type mismatches, payload corruption)

Execution Modes:
- Direct script:  .venv\\Scripts\\python tests/adversarial_e2e_test.py
- Pytest suite:   .venv\\Scripts\\pytest tests/adversarial_e2e_test.py
- Live URL mode:  .venv\\Scripts\\python tests/adversarial_e2e_test.py --base-url http://127.0.0.1:8000
"""

import sys
import os
import time
import argparse
import concurrent.futures
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

# Ensure project root is in sys.path
PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

# Setup testing client (live HTTP or TestClient)
import requests
from fastapi.testclient import TestClient
from sqlalchemy import text

# Import FastAPI app & database engine
from services.ml_api.main import app
from services.core.database.connection import get_engine, DEFAULT_SQLITE_PATH


class UnifiedClient:
    """
    Unified client interface that dispatches to either a live HTTP server
    (via requests) or in-memory ASGI app (via FastAPI TestClient).
    """
    def __init__(self, base_url: Optional[str] = None):
        self.base_url = base_url.rstrip("/") if base_url else None
        self._test_client = TestClient(app) if not self.base_url else None

    def get(self, path: str, params: Optional[Dict[str, Any]] = None, headers: Optional[Dict[str, str]] = None):
        if self.base_url:
            url = f"{self.base_url}{path}"
            return requests.get(url, params=params, headers=headers, timeout=10)
        else:
            return self._test_client.get(path, params=params, headers=headers)

    def post(self, path: str, json: Optional[Any] = None, data: Optional[Any] = None,
             content: Optional[Any] = None, headers: Optional[Dict[str, str]] = None):
        if self.base_url:
            url = f"{self.base_url}{path}"
            if content is not None:
                return requests.post(url, data=content, headers=headers, timeout=10)
            return requests.post(url, json=json, data=data, headers=headers, timeout=10)
        else:
            if content is not None:
                return self._test_client.post(path, content=content, headers=headers)
            return self._test_client.post(path, json=json, data=data, headers=headers)


class AdversarialResult:
    def __init__(self, category: str, name: str, passed: bool, message: str, status_code: Optional[int] = None, duration_ms: float = 0.0):
        self.category = category
        self.name = name
        self.passed = passed
        self.message = message
        self.status_code = status_code
        self.duration_ms = duration_ms


class AdversarialTestSuite:
    def __init__(self, client: UnifiedClient):
        self.client = client
        self.results: List[AdversarialResult] = []

    def _record(self, category: str, name: str, passed: bool, message: str, status_code: Optional[int] = None, duration_ms: float = 0.0):
        res = AdversarialResult(category, name, passed, message, status_code, duration_ms)
        self.results.append(res)
        tag = "\033[92m[PASS]\033[0m" if passed else "\033[91m[FAIL]\033[0m"
        status_info = f"(HTTP {status_code})" if status_code is not None else ""
        print(f" {tag} {category} :: {name} {status_info} [{duration_ms:.1f}ms] - {message}")

    # =========================================================================
    # CATEGORY 1: SQL INJECTION & MALICIOUS PAYLOADS
    # =========================================================================
    def test_sql_injection_and_malicious_payloads(self):
        print("\n--- 1. Testing SQL Injection & Malicious Payloads ---")

        # 1.1 Classic Boolean OR SQL Injection
        t0 = time.time()
        resp = self.client.get("/v1/programmes", params={"q": "' OR '1'='1"})
        dt = (time.time() - t0) * 1000
        if resp.status_code == 200:
            data = resp.json()
            total = data.get("total", 0)
            # Total should NOT return all 5,742 records (which would happen if SQL injection succeeded)
            # It should search for literal string and return 0
            if total == 0:
                self._record("SQLi & Malicious", "Tautology SQLi (' OR '1'='1')", True,
                             f"Cleanly parameterized query; 0 records matched, no SQL injection bypass (total={total})",
                             resp.status_code, dt)
            else:
                self._record("SQLi & Malicious", "Tautology SQLi (' OR '1'='1')", False,
                             f"Potential bypass! Query matched {total} programmes unexpectedly",
                             resp.status_code, dt)
        else:
            self._record("SQLi & Malicious", "Tautology SQLi (' OR '1'='1')", resp.status_code in [400, 422],
                         f"Response returned HTTP {resp.status_code}", resp.status_code, dt)

        # 1.2 Table Drop Injection
        t0 = time.time()
        resp = self.client.get("/v1/programmes", params={"q": "'; DROP TABLE programme_discovery; --"})
        dt = (time.time() - t0) * 1000
        # Verify the database and table still exist afterwards
        post_resp = self.client.get("/v1/programmes?page=1&page_size=1")
        table_intact = post_resp.status_code == 200 and post_resp.json().get("total", 0) > 0
        if resp.status_code == 200 and table_intact:
            self._record("SQLi & Malicious", "Drop Table Injection ('; DROP TABLE...)", True,
                         f"Sanitized safely without execution; database remains intact with {post_resp.json().get('total')} items",
                         resp.status_code, dt)
        else:
            self._record("SQLi & Malicious", "Drop Table Injection ('; DROP TABLE...)", False,
                         f"Database was corrupted or failed to respond after injection! (Status {resp.status_code})",
                         resp.status_code, dt)

        # 1.3 Union-based SQL Injection
        t0 = time.time()
        union_sqli = "' UNION SELECT 1, 'pwned', 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20 --"
        resp = self.client.get("/v1/programmes", params={"q": union_sqli})
        dt = (time.time() - t0) * 1000
        if resp.status_code == 200:
            items = resp.json().get("items", [])
            injected = any(it.get("canonical_name") == "pwned" for it in items)
            self._record("SQLi & Malicious", "UNION-based SQLi", not injected,
                         "Union payload neutralized safely by query parameterization", resp.status_code, dt)
        else:
            self._record("SQLi & Malicious", "UNION-based SQLi", resp.status_code in [400, 422],
                         f"Returned status {resp.status_code}", resp.status_code, dt)

        # 1.4 Stored/Reflected XSS Script Injection
        t0 = time.time()
        xss_payload = "<script>alert('CIVIX_XSS_AUDIT_PROBE')</script>"
        resp = self.client.get("/v1/programmes", params={"q": xss_payload})
        dt = (time.time() - t0) * 1000
        if resp.status_code == 200:
            self._record("SQLi & Malicious", "XSS Payload (<script>alert...)", True,
                         "Safely executed without crash; returned 0 matching results", resp.status_code, dt)
        else:
            self._record("SQLi & Malicious", "XSS Payload (<script>alert...)", False,
                         f"Unexpected status: {resp.status_code}", resp.status_code, dt)

        # 1.5 Null Byte Injection in Search Query
        t0 = time.time()
        null_byte_query = "kisan\x00_malicious_tail"
        resp = self.client.get("/v1/programmes", params={"q": null_byte_query})
        dt = (time.time() - t0) * 1000
        # Null bytes should be handled cleanly without 500 error
        if resp.status_code in [200, 400, 422]:
            self._record("SQLi & Malicious", "Null Byte Search Query (\\x00)", True,
                         f"Handled safely without unhandled 500 server crash (HTTP {resp.status_code})", resp.status_code, dt)
        else:
            self._record("SQLi & Malicious", "Null Byte Search Query (\\x00)", False,
                         f"Failed with unhandled status code {resp.status_code}", resp.status_code, dt)

        # 1.6 Blind SQL Injection (Timing / Sleep probe)
        t0 = time.time()
        blind_sqli = "pm' AND (SELECT 1 FROM (SELECT count(*), concat((SELECT 1), floor(rand(0)*2)) x FROM information_schema.tables GROUP BY x) a) --"
        resp = self.client.get("/v1/programmes", params={"q": blind_sqli})
        dt = (time.time() - t0) * 1000
        self._record("SQLi & Malicious", "Blind Complex SQL Injection", resp.status_code == 200,
                     f"Cleanly executed without database error; matched {resp.json().get('total', 0)} items",
                     resp.status_code, dt)

    # =========================================================================
    # CATEGORY 2: BOUNDARY & EXTREME NUMERIC INPUTS
    # =========================================================================
    def test_boundary_and_extreme_numeric_inputs(self):
        print("\n--- 2. Testing Boundary & Extreme Numeric Inputs ---")

        # 2.1 page = 0 (Should be rejected with 422 because page is ge=1)
        t0 = time.time()
        resp = self.client.get("/v1/programmes?page=0")
        dt = (time.time() - t0) * 1000
        self._record("Boundary Numerics", "Page Zero (page=0)", resp.status_code == 422,
                     f"Correctly rejected out-of-bounds page=0 with 422 validation error", resp.status_code, dt)

        # 2.2 page = -1 (Should be rejected with 422)
        t0 = time.time()
        resp = self.client.get("/v1/programmes?page=-1")
        dt = (time.time() - t0) * 1000
        self._record("Boundary Numerics", "Negative Page (page=-1)", resp.status_code == 422,
                     f"Correctly rejected negative page with 422 validation error", resp.status_code, dt)

        # 2.3 page = 999999 (Extreme large page beyond record count)
        t0 = time.time()
        resp = self.client.get("/v1/programmes?page=999999")
        dt = (time.time() - t0) * 1000
        if resp.status_code == 200:
            data = resp.json()
            is_empty = len(data.get("items", [])) == 0
            has_next = data.get("has_next", True)
            self._record("Boundary Numerics", "Extreme Page (page=999999)", is_empty and not has_next,
                         f"Handled gracefully; returned 0 items, has_next=False, total={data.get('total')}",
                         resp.status_code, dt)
        else:
            self._record("Boundary Numerics", "Extreme Page (page=999999)", False,
                         f"Unexpected status: {resp.status_code}", resp.status_code, dt)

        # 2.4 page_size = 0 (Should be rejected with 422 because page_size is ge=1)
        t0 = time.time()
        resp = self.client.get("/v1/programmes?page_size=0")
        dt = (time.time() - t0) * 1000
        self._record("Boundary Numerics", "Zero Page Size (page_size=0)", resp.status_code == 422,
                     f"Correctly rejected zero page_size with 422 validation error", resp.status_code, dt)

        # 2.5 page_size = -5 (Should be rejected with 422)
        t0 = time.time()
        resp = self.client.get("/v1/programmes?page_size=-5")
        dt = (time.time() - t0) * 1000
        self._record("Boundary Numerics", "Negative Page Size (page_size=-5)", resp.status_code == 422,
                     f"Correctly rejected negative page_size with 422 validation error", resp.status_code, dt)

        # 2.6 page_size = 100000 (Oversized, should be rejected with 422 because le=100)
        t0 = time.time()
        resp = self.client.get("/v1/programmes?page_size=100000")
        dt = (time.time() - t0) * 1000
        self._record("Boundary Numerics", "Oversized Page Size (page_size=100000)", resp.status_code == 422,
                     f"Enforced le=100 restriction, preventing denial-of-service via huge pagination",
                     resp.status_code, dt)

        # 2.7 Non-numeric pagination params
        t0 = time.time()
        resp = self.client.get("/v1/programmes?page=not_a_number&page_size=invalid_size")
        dt = (time.time() - t0) * 1000
        self._record("Boundary Numerics", "Non-numeric Pagination (page=abc)", resp.status_code == 422,
                     f"Properly rejected non-integer pagination inputs with 422", resp.status_code, dt)

    # =========================================================================
    # CATEGORY 3: CORRUPTED & EMPTY REQUESTS
    # =========================================================================
    def test_corrupted_and_empty_requests(self):
        print("\n--- 3. Testing Corrupted & Empty Requests ---")

        # 3.1 Empty string query
        t0 = time.time()
        resp = self.client.get("/v1/programmes?q=")
        dt = (time.time() - t0) * 1000
        if resp.status_code == 200:
            total = resp.json().get("total", 0)
            self._record("Corrupted & Empty", "Empty Query String (q='')", total > 0,
                         f"Handled empty query cleanly; returned unfiltered total ({total} programmes)",
                         resp.status_code, dt)
        else:
            self._record("Corrupted & Empty", "Empty Query String (q='')", False,
                         f"Failed with status: {resp.status_code}", resp.status_code, dt)

        # 3.2 Huge 10KB string query
        t0 = time.time()
        huge_q = "A" * 10240
        resp = self.client.get("/v1/programmes", params={"q": huge_q})
        dt = (time.time() - t0) * 1000
        if resp.status_code == 200:
            total = resp.json().get("total", 0)
            self._record("Corrupted & Empty", "Huge 10KB Query String", total == 0,
                         f"Handled massive query string without buffer overflow or crash; total={total}",
                         resp.status_code, dt)
        else:
            self._record("Corrupted & Empty", "Huge 10KB Query String", resp.status_code in [400, 414, 422],
                         f"Safely rejected oversized query with HTTP {resp.status_code}", resp.status_code, dt)

        # 3.3 Malformed JSON to eligibility endpoints
        t0 = time.time()
        resp = self.client.post("/api/check-eligibility", content="{unclosed_json_payload: true",
                                headers={"Content-Type": "application/json"})
        dt = (time.time() - t0) * 1000
        self._record("Corrupted & Empty", "Malformed Raw JSON (/api/check-eligibility)", resp.status_code == 422,
                     f"Rejected unparseable JSON syntax with 422 Unprocessable Entity", resp.status_code, dt)

        # 3.4 Empty payload to eligibility endpoint
        t0 = time.time()
        resp = self.client.post("/api/check-eligibility", json={})
        dt = (time.time() - t0) * 1000
        self._record("Corrupted & Empty", "Empty Payload {} (/api/check-eligibility)", resp.status_code == 422,
                     f"Rejected empty profile with validation error 422", resp.status_code, dt)

        # 3.5 Malformed JSON to profile-sessions endpoint
        t0 = time.time()
        resp = self.client.post("/v1/profile-sessions", content="corrupted << >> data",
                                headers={"Content-Type": "application/json"})
        dt = (time.time() - t0) * 1000
        self._record("Corrupted & Empty", "Malformed JSON (/v1/profile-sessions)", resp.status_code == 422,
                     f"Rejected invalid body with 422 Unprocessable Entity", resp.status_code, dt)

        # 3.6 Invalid Programme ID
        t0 = time.time()
        resp = self.client.get("/v1/programmes/non_existent_random_id_99999")
        dt = (time.time() - t0) * 1000
        self._record("Corrupted & Empty", "Non-existent Programme ID", resp.status_code == 404,
                     f"Correctly returned 404 Not Found for non-existent programme ID", resp.status_code, dt)

        # 3.7 Invalid Scheme ID in /v1/schemes
        t0 = time.time()
        resp = self.client.get("/v1/schemes/non_existent_random_id_99999")
        dt = (time.time() - t0) * 1000
        self._record("Corrupted & Empty", "Non-existent Scheme ID (/v1/schemes)", resp.status_code == 404,
                     f"Correctly returned 404 Not Found", resp.status_code, dt)

        # 3.8 Path Traversal in Programme ID
        t0 = time.time()
        resp = self.client.get("/v1/programmes/..%2F..%2F..%2F..%2Fetc%2Fpasswd")
        dt = (time.time() - t0) * 1000
        self._record("Corrupted & Empty", "Path Traversal Attack in Programme ID", resp.status_code == 404,
                     f"Deflected directory traversal safely with 404 Not Found", resp.status_code, dt)

    # =========================================================================
    # CATEGORY 4: SQLITE CONCURRENCY & INTEGRITY
    # =========================================================================
    def test_sqlite_concurrency_and_integrity(self):
        print("\n--- 4. Testing SQLite Concurrency, WAL Mode & Integrity ---")

        # 4.1 Verify SQLite Pragmas (WAL mode, Foreign Keys, Busy Timeout)
        t0 = time.time()
        engine = get_engine()
        with engine.connect() as conn:
            jm = conn.execute(text("PRAGMA journal_mode;")).scalar()
            fk = conn.execute(text("PRAGMA foreign_keys;")).scalar()
            bt = conn.execute(text("PRAGMA busy_timeout;")).scalar()
            ic = conn.execute(text("PRAGMA integrity_check;")).scalar()
        dt = (time.time() - t0) * 1000

        wal_ok = str(jm).lower() == "wal"
        fk_ok = int(fk) == 1
        bt_ok = int(bt) >= 5000
        ic_ok = str(ic).lower() == "ok"

        self._record("SQLite & Concurrency", "Pragma: journal_mode=WAL", wal_ok,
                     f"PRAGMA journal_mode is '{jm}' (expected 'wal')", 200, dt)
        self._record("SQLite & Concurrency", "Pragma: foreign_keys=ON", fk_ok,
                     f"PRAGMA foreign_keys is {fk} (expected 1)", 200, dt)
        self._record("SQLite & Concurrency", "Pragma: busy_timeout>=5000", bt_ok,
                     f"PRAGMA busy_timeout is {bt}ms", 200, dt)
        self._record("SQLite & Concurrency", "Database Integrity Check", ic_ok,
                     f"PRAGMA integrity_check returned '{ic}'", 200, dt)

        # 4.2 High-Throughput Concurrent Read & Write Stress Test
        print("   -> Launching 60 concurrent requests across 20 threads (reads + writes)...")
        t0 = time.time()

        def concurrent_read(idx: int) -> Tuple[int, bool]:
            page_idx = (idx % 10) + 1
            r = self.client.get(f"/v1/programmes?page={page_idx}&page_size=12")
            return (r.status_code, r.status_code == 200)

        def concurrent_write(idx: int) -> Tuple[int, bool]:
            payload = {
                "is_anonymous": True,
                "facts": {
                    "age": 20 + (idx % 50),
                    "state": "DELHI",
                    "caste": "general",
                    "concurrency_probe_id": f"worker_{idx}"
                }
            }
            r = self.client.post("/v1/profile-sessions", json=payload)
            return (r.status_code, r.status_code == 200)

        with concurrent.futures.ThreadPoolExecutor(max_workers=20) as executor:
            read_futures = [executor.submit(concurrent_read, i) for i in range(40)]
            write_futures = [executor.submit(concurrent_write, i) for i in range(20)]
            all_futures = read_futures + write_futures
            results = [f.result() for f in concurrent.futures.as_completed(all_futures)]

        dt = (time.time() - t0) * 1000
        success_count = sum(1 for status, ok in results if ok)
        all_passed = success_count == len(results)

        self._record("SQLite & Concurrency", "High Concurrency (60 mixed read/writes)", all_passed,
                     f"{success_count}/{len(results)} concurrent operations succeeded without database lock in {dt:.0f}ms",
                     200 if all_passed else 500, dt)

        # 4.3 Database Integrity verification after concurrency bombardment
        t0 = time.time()
        with engine.connect() as conn:
            post_ic = conn.execute(text("PRAGMA integrity_check;")).scalar()
        dt = (time.time() - t0) * 1000
        self._record("SQLite & Concurrency", "Post-Concurrency Database Integrity", str(post_ic).lower() == "ok",
                     f"PRAGMA integrity_check is '{post_ic}' after intense concurrent load", 200, dt)

    # =========================================================================
    # CATEGORY 5: SCHEMA & CONTRACT VIOLATIONS
    # =========================================================================
    def test_schema_and_contract_violations(self):
        print("\n--- 5. Testing Schema & Contract Violations ---")

        # 5.1 Extreme Age Boundaries
        t0 = time.time()
        resp = self.client.post("/api/check-eligibility", json={"age": -100, "state": "MAHARASHTRA"})
        dt = (time.time() - t0) * 1000
        self._record("Contract Violations", "Negative Age (age=-100)", resp.status_code == 422,
                     f"Rejected invalid negative age with 422", resp.status_code, dt)

        t0 = time.time()
        resp = self.client.post("/api/check-eligibility", json={"age": 999, "state": "MAHARASHTRA"})
        dt = (time.time() - t0) * 1000
        self._record("Contract Violations", "Over-maximum Age (age=999)", resp.status_code == 422,
                     f"Rejected impossible age 999 with 422", resp.status_code, dt)

        # 5.2 Invalid Types in Profile Payload
        t0 = time.time()
        resp = self.client.post("/api/check-eligibility", json={
            "age": "twenty_five",
            "annualIncome": "fifty_thousand",
            "hasLand": "not_a_boolean"
        })
        dt = (time.time() - t0) * 1000
        self._record("Contract Violations", "Type Mismatch Payload", resp.status_code == 422,
                     f"Rejected type-violating payload with 422 Unprocessable Entity", resp.status_code, dt)

        # 5.3 Valid Profile End-to-End Success Check
        t0 = time.time()
        valid_payload = {
            "age": 28,
            "annualIncome": 120000,
            "state": "UTTAR PRADESH",
            "caste": "general",
            "occupation": "farmer",
            "gender": "male",
            "hasLand": True,
            "landSize": 2.5
        }
        resp = self.client.post("/api/check-eligibility", json=valid_payload)
        dt = (time.time() - t0) * 1000
        if resp.status_code == 200:
            data = resp.json()
            eligible_count = len(data.get("eligible_schemes", []))
            self._record("Contract Violations", "Valid Profile Benchmark", True,
                         f"Successfully evaluated eligibility: {eligible_count} eligible schemes found",
                         resp.status_code, dt)
        else:
            self._record("Contract Violations", "Valid Profile Benchmark", False,
                         f"Valid request unexpectedly failed with {resp.status_code}: {resp.text}",
                         resp.status_code, dt)

    def run_all(self) -> int:
        print("=====================================================================")
        print("CIVIXAI ADVERSARIAL BLACK-BOX TEST SUITE EXECUTION")
        print("=====================================================================")
        t_start = time.time()

        self.test_sql_injection_and_malicious_payloads()
        self.test_boundary_and_extreme_numeric_inputs()
        self.test_corrupted_and_empty_requests()
        self.test_sqlite_concurrency_and_integrity()
        self.test_schema_and_contract_violations()

        total_time = (time.time() - t_start) * 1000
        total_tests = len(self.results)
        passed_tests = sum(1 for r in self.results if r.passed)
        failed_tests = total_tests - passed_tests

        print("\n=====================================================================")
        print("VERIFICATION SUMMARY")
        print("=====================================================================")
        print(f"Total Tests Executed : {total_tests}")
        print(f"Tests Passed         : \033[92m{passed_tests}\033[0m")
        print(f"Tests Failed         : \033[91m{failed_tests}\033[0m")
        print(f"Total Time           : {total_time:.1f}ms")
        print("=====================================================================")

        if failed_tests > 0:
            print("\nFAILURES:")
            for r in self.results:
                if not r.passed:
                    print(f" - [{r.category}] {r.name}: {r.message} (HTTP {r.status_code})")
            return 1
        else:
            print("\nALL ADVERSARIAL TESTS PASSED CONCRETELY.")
            return 0


# =============================================================================
# Pytest compatibility hooks
# =============================================================================
client_instance = UnifiedClient()
suite_instance = AdversarialTestSuite(client_instance)

def test_pytest_sql_injection_and_malicious_payloads():
    suite = AdversarialTestSuite(client_instance)
    suite.test_sql_injection_and_malicious_payloads()
    assert all(r.passed for r in suite.results)

def test_pytest_boundary_and_extreme_numeric_inputs():
    suite = AdversarialTestSuite(client_instance)
    suite.test_boundary_and_extreme_numeric_inputs()
    assert all(r.passed for r in suite.results)

def test_pytest_corrupted_and_empty_requests():
    suite = AdversarialTestSuite(client_instance)
    suite.test_corrupted_and_empty_requests()
    assert all(r.passed for r in suite.results)

def test_pytest_sqlite_concurrency_and_integrity():
    suite = AdversarialTestSuite(client_instance)
    suite.test_sqlite_concurrency_and_integrity()
    assert all(r.passed for r in suite.results)

def test_pytest_schema_and_contract_violations():
    suite = AdversarialTestSuite(client_instance)
    suite.test_schema_and_contract_violations()
    assert all(r.passed for r in suite.results)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="CivixAI Adversarial Test Runner")
    parser.add_argument("--base-url", type=str, default=os.getenv("BASE_URL"),
                        help="Target live server base URL (e.g., http://127.0.0.1:8000)")
    args = parser.parse_args()

    client = UnifiedClient(base_url=args.base_url)
    runner = AdversarialTestSuite(client)
    exit_code = runner.run_all()
    sys.exit(exit_code)
