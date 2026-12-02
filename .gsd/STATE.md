# State

## 2026-12-02

- Repository discovered at `D:\Projects\CivixAI`; worktree is clean.
- Existing voice flow already has browser dictation, live preview chips, chat extraction and read-aloud.
- Task 1 complete: Docker now injects the internal ML API URL during the Next.js build, preventing `/v1/*` rewrites from being baked with the loopback fallback. Docker Compose no longer supplies a shared default governance token; an unset token leaves governance endpoints fail-closed.
- Task 2 complete: material facts extracted from a conversational/voice entry require citizen confirmation before eligibility evaluation; browser-flow privacy language now avoids an absolute provider-wide claim.
- Task 3 complete: `npm test` passed (9 tests), `npm run typecheck` passed, and `npm run build` generated a production build successfully.
- Known follow-up: Next.js 16 reports that React 18 support is deprecated and will be removed in Next.js 17; schedule a separately-tested React 19 upgrade before that migration.
- Task 6 complete: the chat journey records a citizen-declared input route without claiming that CivixAI can detect a Wispr Flow installation or session.
- Task 5 complete: landing Flow-first setup and public guidance no longer imply that CivixAI can detect Flow installation or use. The browser microphone remains available only as an explicit accessibility fallback.
- Wispr Flow-first plan approved after official research. Current phase: Tasks 4–6 in parallel; no claim of detecting/connecting to Flow is permitted.
- Tasks 4–7 complete: the landing and chat routes now prioritize user-declared Wispr Flow dictation, retain accessible browser/keyboard fallbacks, and expose only truthful provenance. All automated checks passed.
- Task 4 complete: a dependency-free policy module defines Flow as the primary declared route, retains accessibility fallbacks, and blocks verified/connected/mandatory claims that the web application cannot substantiate.
