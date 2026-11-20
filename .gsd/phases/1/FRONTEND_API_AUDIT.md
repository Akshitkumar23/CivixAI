# Frontend & Next.js API Audit Report

**Date:** 2026-11-20  
**Target:** CivixAI Frontend & Next.js API Route Layer (`d:\Projects\CivixAI`)  
**Auditor:** GSD Researcher (Frontend & Next.js API Auditor)  
**Status:** Complete

---

## 1. Executive Summary

A comprehensive diagnostic audit of the CivixAI frontend and API layer was conducted. While TypeScript type checking (`tsc --noEmit`) and the Next.js production build (`next build`) compile with exit code 0, critical security vulnerabilities, aggressive timing thresholds, platform-specific process spawning, host-binding discrepancies, and UI navigation disconnects were identified across the codebase.

Key discoveries include:
1. **Critical Remote Code Execution (RCE) / Python Code Injection Vulnerability** via unescaped string interpolation into Python `-c` execution in `src/app/api/programmes/route.ts` and `src/app/api/programmes/[id]/route.ts`.
2. **Aggressive 1.2s Timeout with Subprocess Spawning Fallback**: Five Next.js API routes abort backend fetches after 1200ms and spawn `.venv\Scripts\python.exe` subprocesses on every request, which is Windows-specific and adds 200–500ms latency.
3. **Hardcoded Upstream Bindings (`localhost` vs `127.0.0.1`)**: Inconsistent hostname resolution in Node 18+ on Windows defaults to IPv6 `::1`, failing against uvicorn bound to `127.0.0.1:8000`.
4. **Client-Side Direct Backend Fetching in `'use client'`**: `src/app/admin/review/page.tsx` makes direct HTTP calls to `http://127.0.0.1:8000`, bypassing Next.js rewrites and causing CORS / deployment failures.
5. **UI Parameter Disconnect**: Ministry and State browsing pages generate links with query parameters (`/programmes?ministry=...` and `/programmes?state=...`), but `src/app/programmes/page.tsx` does not read `useSearchParams()`, rendering the entire 4,645-programme catalogue unfiltered.
6. **False Questionnaire Completion**: If the backend is offline, `AdaptiveQuestionnaire` falls into a completion state showing "Profile Assessment Complete! 0 Qualifying Schemes" instead of an error or retry state.

---

## 2. Empirical Verification & Build Diagnostics

### 2.1 TypeScript Type Checking (`tsc --noEmit`)
- **Command:** `npm run typecheck` (`tsc --noEmit`)
- **Exit Code:** `0`
- **Output:** Clean pass, 0 type errors.

### 2.2 ESLint Validation (`eslint src`)
- **Command:** `npm run lint` (`eslint src`)
- **Exit Code:** `0`
- **Problems:** 0 errors, 5 warnings:
  - `src/app/layout.tsx:20:9`: `@next/next/no-page-custom-font` (Custom font tag in layout).
  - `src/app/programmes/page.tsx:112:6`: `react-hooks/exhaustive-deps` (Missing `fetchProgrammes` dependency in `useEffect`).
  - `src/components/canvas/CoreAIHeroBackground.tsx:177:26`: `react-hooks/exhaustive-deps` (`mountRef.current` used directly in effect cleanup).
  - `src/components/canvas/ThreeDBackground.tsx:85:26`: `react-hooks/exhaustive-deps` (`mountRef.current` used directly in effect cleanup).
  - `src/components/questionnaire/AdaptiveQuestionnaire.tsx:99:6`: `react-hooks/exhaustive-deps` (Missing `loadState` dependency in `useEffect`).

### 2.3 Next.js Production Build (`next build`)
- **Command:** `npm run build` (`next build`)
- **Exit Code:** `0`
- **Build Metrics:** Compiled successfully in 24.3s with Turbopack; 20 static and dynamic routes generated.
- **Configuration Note:** `next.config.ts` line 12–14 defines:
  ```ts
  typescript: {
    ignoreBuildErrors: true,
  }
  ```
  While `tsc --noEmit` currently passes, `ignoreBuildErrors: true` masks any future type breakages during CI/CD builds.

---

## 3. API Layer Vulnerabilities & Architectural Defects (`src/app/api/`)

### 3.1 CRITICAL: Remote Code Execution / Python Code Injection via String Interpolation
- **Files:**
  - `src/app/api/programmes/route.ts:23-40`
  - `src/app/api/programmes/[id]/route.ts:23`
- **Root Cause:** In the fallback function `fetchFromPythonBackend`, query parameters are directly injected into a Python script passed via `-c`:
  ```ts
  // src/app/api/programmes/route.ts:23
  q = "${urlParams.get('q') || ''}".strip()
  jurisdiction = "${urlParams.get('jurisdiction') || ''}".strip()
  programme_type = "${urlParams.get('programme_type') || ''}".strip()
  ...
  page = int("${urlParams.get('page') || '1'}")
  ```
- **Vulnerability Impact:**
  - **Malicious Exploitation:** An attacker submitting `?q="; import os; os.system("calc"); #` executes arbitrary code on the host server under the Next.js process user.
  - **Syntax Crashes:** Any legitimate user query containing double quotes (e.g., `?q="pm kisan"`) creates an invalid string literal in Python, throwing `SyntaxError: invalid syntax` and causing a 500 error.
  - **Uncaught ValueErrors:** Non-numeric page parameters (e.g., `?page=abc`) execute `int("abc")`, raising a Python `ValueError` and exiting with code 1.
- **Empirical Proof:** Spawning Python with an unescaped double quote:
  ```powershell
  .venv\Scripts\python.exe -c 'q = ""hello "world""".strip()'
  # Result: NameError: name 'hello' is not defined / SyntaxError: invalid syntax (Exit code 1)
  ```

### 3.2 Fragile 1.2s Timeout & Heavy Subprocess Spawning
- **Files:**
  - `src/app/api/programmes/route.ts:227`
  - `src/app/api/programmes/[id]/route.ts:160`
  - `src/app/api/programmes/filters/route.ts:86`
  - `src/app/api/programmes/ministry/route.ts:84`
  - `src/app/api/programmes/state/route.ts:90`
- **Root Cause:** Each route sets an aggressive 1200ms timeout on the upstream FastAPI request:
  ```ts
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1200);
  ```
  If FastAPI experiences cold start, heavy load, or a full-text search across 4,645 database records taking >1.2s, the fetch aborts and triggers child process creation (`child_process.spawn`).
- **Performance Impact:** Process spawning on Windows takes 200–500ms per request. Under concurrent user traffic, repeated Python process spawning causes severe CPU spiking and memory contention.

### 3.3 Platform-Specific Hardcoded Path (`.venv\Scripts\python.exe`)
- **Files:**
  - `src/app/api/programmes/route.ts:12`
  - `src/app/api/programmes/[id]/route.ts:12`
  - `src/app/api/programmes/filters/route.ts:12`
  - `src/app/api/programmes/ministry/route.ts:12`
  - `src/app/api/programmes/state/route.ts:12`
- **Root Cause:** All five routes construct the executable path with:
  ```ts
  const pyExe = path.join(process.cwd(), '.venv', 'Scripts', 'python.exe');
  ```
- **Portability Impact:** This path is hardcoded for Windows. It will immediately fail with `ENOENT` on Linux, Docker containers, MacOS, or Vercel serverless runtimes where Python resides in `.venv/bin/python` or `/usr/bin/python3`.

### 3.4 Hostname Resolution Mismatch (`localhost` vs `127.0.0.1`)
- **Files:**
  - `src/app/api/check-eligibility/route.ts:6`: `const ML_SERVICE_URL = process.env.ML_API_URL || 'http://localhost:8000';`
  - `src/app/api/recommend/route.ts:6`: `const ML_SERVICE_URL = process.env.ML_API_URL || 'http://localhost:8000';`
  - `src/app/api/rag/route.ts:3`: `const ML_SERVICE_URL = process.env.ML_API_URL || 'http://localhost:8000';`
- **Root Cause:** `package.json` (`dev:backend`) and `next.config.ts` bind to `127.0.0.1:8000`:
  ```json
  "dev:backend": "python -m uvicorn services.ml_api.main:app --host 127.0.0.1 --port 8000 --reload"
  ```
  On Windows with Node 18+, `fetch('http://localhost:8000')` resolves to IPv6 `::1`. Because uvicorn only listens on IPv4 `127.0.0.1`, requests fail with `ECONNREFUSED ::1:8000`.

### 3.5 Insecure & Orphaned File Disclosure Endpoint (`src/app/api/schemes/route.ts`)
- **File:** `src/app/api/schemes/route.ts:14-28`
- **Root Cause:** The route accepts a `?file=...` query parameter and reads arbitrary files from `src/lib/` or `data/master/` using `path.basename(fileName)`.
- **Finding:** Grepping all `.ts` and `.tsx` files revealed that **zero components or callers** in the entire codebase use this route. It is dead code that exposes local files.

### 3.6 Hardcoded Data Constants in API Responses
- **Files:**
  - `src/app/api/programmes/route.ts:183, 186-192`:
    ```json
    "certified_recommendation_pool": 27,
    "source_counts": {
        "canonical_master": 4645,
        "myscheme_portal": 5154,
        "india_gov_schemes": 20,
        "gov_services_portal": 20,
        "dbt_bharat": 20,
        "data_gov_in": 8
    }
    ```
  - `src/app/api/programmes/filters/route.ts:48`: `"certified_recommendation_pool": 27`
- **Defect:** Magic numbers are hardcoded rather than dynamically computed from `civix.db`.

### 3.7 N+1 SQL Queries in Fallback Scripts
- **Files:**
  - `src/app/api/programmes/ministry/route.ts:45-48`: Iterates over every distinct ministry in Python and executes an individual `SELECT category ... WHERE ministry = ?` query for each one.
  - `src/app/api/programmes/state/route.ts:51-54`: Iterates over every state and executes an individual query.
- **Defect:** Incurs 50+ sequential database queries per request during fallback.

---

## 4. Frontend UI Pages & Components Audit

### 4.1 Direct Backend Calls in Client-Side Component (`src/app/admin/review/page.tsx`)
- **Lines:** 101, 102, 120, 134, 163, 188
- **Code:**
  ```ts
  fetch("http://127.0.0.1:8000/v1/admin/verification-coverage")
  fetch("http://127.0.0.1:8000/v1/admin/review-queue")
  fetch(`http://127.0.0.1:8000/v1/admin/review-queue/${id}`)
  fetch(`http://127.0.0.1:8000/v1/admin/review-queue/${selectedChangeSet.id}/approve`, ...)
  ```
- **Defect:** A client-side React component (`'use client'`) hardcodes `http://127.0.0.1:8000`.
- **Impact:**
  1. Any user accessing the application from another machine, phone, or remote deployment fails because `127.0.0.1` refers to the user's local browser device.
  2. Bypasses Next.js rewrites configured in `next.config.ts`.
  3. Violates CORS when the frontend domain/port differs from backend.

### 4.2 Query Parameter Disconnect in `src/app/programmes/page.tsx`
- **References:**
  - `src/app/programmes/ministry/page.tsx:106`: `<Link href={`/programmes?ministry=${encodeURIComponent(m.ministry)}`}>`
  - `src/app/programmes/state/page.tsx:119`: `<Link href={`/programmes?state=${encodeURIComponent(st.state_name)}`}>`
- **Defect:** `src/app/programmes/page.tsx` **never reads** `useSearchParams()`.
  - Lines 55–62 define:
    ```ts
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedJurisdiction, setSelectedJurisdiction] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('');
    const [selectedState, setSelectedState] = useState('');
    const [selectedEligibilityStatus, setSelectedEligibilityStatus] = useState('');
    const [selectedSort, setSelectedSort] = useState('name_asc');
    ```
  - It lacks a `selectedMinistry` state entirely.
  - When a user clicks "View Initiatives" on any ministry card or "Explore Schemes in Maharashtra", the catalogue opens showing all 4,645 schemes completely unfiltered.

### 4.3 Missing Pagination Reset on Filter Modification
- **File:** `src/app/programmes/page.tsx:107-112`
- **Defect:** The `useEffect` that triggers `fetchProgrammes()` watches filter states, but none of the filter change handlers (search query, dropdown selections) reset `page` to `1`.
- **Impact:** If a user navigates to Page 4 and then selects a filter that only has 10 results (1 page), `page` remains `4`, and the API returns an empty list `[]`. The user sees a blank "No programmes found" message despite matches existing.

### 4.4 Unrendered Prop / Trapped User in `AdaptiveQuestionnaire.tsx`
- **File:** `src/components/questionnaire/AdaptiveQuestionnaire.tsx:74, 77`
- **Defect:** The component accepts `onSwitchToClassic?: () => void;` in its interface and function signature, but never renders a button, link, or handler calling it anywhere in its 785 lines of code.
- **Impact:** In `src/app/check-eligibility/page.tsx:372`:
  `<AdaptiveQuestionnaire onSwitchToClassic={() => setUseAdaptive(false)} />`
  The user is permanently locked in the adaptive questionnaire and cannot access the standard form.

### 4.5 False Completion State on Backend Outage
- **File:** `src/components/questionnaire/AdaptiveQuestionnaire.tsx:128-133, 315, 681-720`
- **Defect:** When the backend is offline:
  ```ts
  } catch (err) {
    console.error("Failed to load questionnaire state", err);
    setValidationError("Connecting to local CivixAI Intelligence Engine...");
  } finally {
    setLoading(false);
  }
  ```
  `state` remains `null`. Line 315 evaluates:
  ```ts
  const isCompleted = state?.is_completed || !state?.current_question;
  ```
  Because `state?.current_question` is undefined, `isCompleted` evaluates to `true`!
- **Impact:** The component renders the celebratory completion card:
  *"Profile Assessment Complete! 0 Qualifying Schemes Found"*
  The user believes their profile was evaluated and they qualified for 0 schemes, when in reality the server failed to connect.

### 4.6 Dual-System Scheme Detail Discrepancy
- **Files:**
  - `src/app/programmes/[id]/page.tsx`: Queries `/api/programmes/${id}` (covers 4,645 schemes from `civix.db`).
  - `src/app/scheme/[id]/page.tsx`: Queries `/v1/schemes/${id}` and falls back to reading `data/master/schemes_master.csv` (contains only 166 schemes).
- **Defect:** `src/app/recommendations/page.tsx:100` constructs scheme links as `/scheme/${encodeURIComponent(item.id)}`. If the ML backend is down, any scheme outside the 166 CSV items returns a 404 "Scheme Not Found" page.

### 4.7 Potential Server-Side Crash in `src/app/scheme/[id]/page.tsx:199`
- **Line:** 199
- **Code:**
  ```ts
  const docsList: string[] = documents_required
    ? documents_required.split(',').map((d: string) => d.trim()).filter(Boolean)
    : [];
  ```
- **Defect:** If `documents_required` is provided by FastAPI as an array of strings (`List[str]`), calling `.split(',')` throws an unhandled `TypeError: documents_required.split is not a function`, causing a 500 error in the Next.js server component.

### 4.8 Header Layout and Navigation Occlusion
- **File:** `src/components/Header.tsx:16, 35`
- **Defects:**
  1. **Conflicting CSS positioning:** Line 16 applies both `fixed top-0` and `sticky` when `pathname !== '/'`.
  2. **Navigation hidden on inner pages:** Line 35 hides all navigation links (`All Programmes`, `How It Works`, `Features`, `Check Eligibility`) on every page other than `/`. Users on `/programmes` or `/scheme/[id]` have no navigational controls except the back button.

---

## 5. Lean Fix Recommendations (Ponytail Principles)

Applying the Ponytail principle—"the smallest change that fully solves the problem":

1. **Fix Code Injection in `src/app/api/programmes/route.ts` & `[id]/route.ts`**:
   - Replace Python string templating with CLI argument passing (`sys.argv[1]`, `sys.argv[2]`) or pass a JSON payload over `stdin`.
   - Even simpler: Query the SQLite database directly from Node.js (or rely on FastAPI with a proper timeout of 5–10s instead of 1.2s).
2. **Standardize Upstream Host**:
   - Replace all `http://localhost:8000` defaults with `http://127.0.0.1:8000` across `check-eligibility`, `recommend`, and `rag` routes.
3. **Use Relative URLs for Admin & Rewrite-Backed Routes**:
   - Change `fetch("http://127.0.0.1:8000/v1/admin/...")` in `src/app/admin/review/page.tsx` to relative `/v1/admin/...`, allowing Next.js rewrites in `next.config.ts` to proxy them seamlessly.
4. **Wire Query Parameters in `src/app/programmes/page.tsx`**:
   - Read `useSearchParams()` to initialize `searchQuery`, `selectedState`, `selectedMinistry`, and `selectedCategory`.
   - Add `setPage(1)` inside filter change handlers.
5. **Fix Error State in `AdaptiveQuestionnaire.tsx`**:
   - When `state` is null and loading finishes, display a connection error / retry card with a button calling `onSwitchToClassic`, instead of defaulting `isCompleted` to true.
6. **Safe Array Handling for `documents_required`**:
   - In `src/app/scheme/[id]/page.tsx:199`:
     ```ts
     const docsList: string[] = typeof documents_required === 'string'
       ? documents_required.split(',').map((d: string) => d.trim()).filter(Boolean)
       : Array.isArray(documents_required) ? documents_required : [];
     ```
7. **Clean Header Classes**:
   - In `src/components/Header.tsx:16`, remove `sticky` when `fixed` is present, and keep main navigation links accessible on inner pages.
