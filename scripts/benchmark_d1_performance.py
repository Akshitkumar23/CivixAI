import concurrent.futures
import json
import os
import random
import sqlite3
import time
from pathlib import Path
from typing import List, Dict, Any

PROJECT_ROOT = Path(__file__).resolve().parent.parent
DB_PATH = PROJECT_ROOT / "d1" / "civix_d1.db"

assert DB_PATH.exists(), f"Database not found at {DB_PATH}"

def get_conn():
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode = WAL;")
    conn.execute("PRAGMA synchronous = NORMAL;")
    return conn

def run_single_query(conn, query_type: str, param: Any) -> float:
    cursor = conn.cursor()
    t0 = time.perf_counter()
    if query_type == "pk_lookup":
        cursor.execute("SELECT * FROM programme_discovery WHERE programme_id = ? LIMIT 1", (param,))
        _ = cursor.fetchone()
    elif query_type == "scheme_details":
        cursor.execute("""
            SELECT s.id, s.canonical_name, s.current_version_number, sv.id as vid, sv.summary
            FROM schemes s
            JOIN scheme_versions sv ON sv.scheme_id = s.id AND sv.version_number = s.current_version_number
            WHERE s.id = ?
        """, (param,))
        _ = cursor.fetchone()
    elif query_type == "welfare_list":
        cursor.execute("""
            SELECT programme_id, canonical_name, category, jurisdiction, applicability
            FROM programme_discovery
            WHERE is_welfare_scheme = 1
            ORDER BY canonical_name ASC
            LIMIT ? OFFSET ?
        """, (param["limit"], param["offset"]))
        _ = cursor.fetchall()
    elif query_type == "rules_lookup":
        cursor.execute("SELECT * FROM eligibility_rules WHERE scheme_version_id = ?", (param,))
        _ = cursor.fetchall()
    elif query_type == "benefits_lookup":
        cursor.execute("SELECT * FROM benefits WHERE scheme_version_id = ?", (param,))
        _ = cursor.fetchall()
    elif query_type == "docs_lookup":
        cursor.execute("SELECT * FROM document_requirements WHERE scheme_version_id = ?", (param,))
        _ = cursor.fetchall()
    t1 = time.perf_counter()
    duration_ms = (t1 - t0) * 1000.0
    return duration_ms

def benchmark():
    conn = get_conn()

    # Pre-fetch candidate IDs
    c = conn.cursor()
    c.execute("SELECT programme_id FROM programme_discovery LIMIT 500")
    prog_ids = [r[0] for r in c.fetchall()]

    c.execute("SELECT s.id, sv.id FROM schemes s JOIN scheme_versions sv ON sv.scheme_id = s.id AND sv.version_number = s.current_version_number")
    scheme_version_pairs = c.fetchall()

    print(f"Loaded {len(prog_ids)} programme IDs and {len(scheme_version_pairs)} scheme versions.")

    # 1. Cold start measurement (first query on fresh connection)
    fresh_conn = get_conn()
    t0 = time.perf_counter()
    cur = fresh_conn.cursor()
    cur.execute("SELECT * FROM programme_discovery WHERE programme_id = ? LIMIT 1", (prog_ids[0],))
    _ = cur.fetchone()
    cold_latency_ms = (time.perf_counter() - t0) * 1000.0
    print(f"Cold query latency: {cold_latency_ms:.3f} ms")
    fresh_conn.close()

    # 2. Sequential 1,000 queries battery
    durations = []
    errors = 0
    total_queries = 1000

    for i in range(total_queries):
        q_choice = i % 6
        try:
            if q_choice == 0:
                p = random.choice(prog_ids)
                dur = run_single_query(conn, "pk_lookup", p)
            elif q_choice == 1:
                p = random.choice(scheme_version_pairs)[0]
                dur = run_single_query(conn, "scheme_details", p)
            elif q_choice == 2:
                dur = run_single_query(conn, "welfare_list", {"limit": 24, "offset": random.randint(0, 100)})
            elif q_choice == 3:
                vid = random.choice(scheme_version_pairs)[1]
                dur = run_single_query(conn, "rules_lookup", vid)
            elif q_choice == 4:
                vid = random.choice(scheme_version_pairs)[1]
                dur = run_single_query(conn, "benefits_lookup", vid)
            else:
                vid = random.choice(scheme_version_pairs)[1]
                dur = run_single_query(conn, "docs_lookup", vid)
            durations.append(dur)
        except Exception as e:
            errors += 1

    durations.sort()
    p50 = durations[int(0.50 * len(durations))]
    p95 = durations[int(0.95 * len(durations))]
    p99 = durations[int(0.99 * len(durations))]
    avg = sum(durations) / len(durations)
    min_lat = min(durations)
    max_lat = max(durations)

    print(f"\n--- 1,000 Sequential Database Queries ---")
    print(f"Total: {total_queries}, Errors: {errors} (Error Rate: {errors/total_queries*100:.2f}%)")
    print(f"Min: {min_lat:.3f} ms | Avg: {avg:.3f} ms | Max: {max_lat:.3f} ms")
    print(f"p50: {p50:.3f} ms | p95: {p95:.3f} ms | p99: {p99:.3f} ms")

    # 3. Concurrent Stress Testing (10, 25, 50 workers)
    for workers in [10, 25, 50]:
        t_start = time.perf_counter()
        concurrent_durations = []
        c_errors = 0

        def worker_task(task_id):
            local_conn = get_conn()
            task_durs = []
            errs = 0
            for j in range(20): # 20 queries per worker
                try:
                    p = random.choice(prog_ids)
                    d = run_single_query(local_conn, "pk_lookup", p)
                    task_durs.append(d)
                except Exception:
                    errs += 1
            local_conn.close()
            return task_durs, errs

        with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as executor:
            futures = [executor.submit(worker_task, w) for w in range(workers)]
            for fut in concurrent.futures.as_completed(futures):
                td, er = fut.result()
                concurrent_durations.extend(td)
                c_errors += er

        t_end = time.perf_counter()
        total_c_queries = len(concurrent_durations)
        throughput = total_c_queries / (t_end - t_start)
        concurrent_durations.sort()
        cp50 = concurrent_durations[int(0.50 * total_c_queries)]
        cp95 = concurrent_durations[int(0.95 * total_c_queries)]
        cp99 = concurrent_durations[int(0.99 * total_c_queries)]
        print(f"\n--- Concurrent Stress Test: {workers} Workers ({total_c_queries} queries) ---")
        print(f"Throughput: {throughput:.1f} queries/sec | Total Time: {(t_end - t_start)*1000:.1f} ms")
        print(f"p50: {cp50:.3f} ms | p95: {cp95:.3f} ms | p99: {cp99:.3f} ms | Errors: {c_errors} ({c_errors/total_c_queries*100:.2f}%)")

if __name__ == "__main__":
    benchmark()
