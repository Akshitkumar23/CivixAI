# State

## 2026-12-02

- Repository discovered at `D:\Projects\CivixAI`; worktree is clean.
- Existing voice flow already has browser dictation, live preview chips, chat extraction and read-aloud.
- Task 1 complete: Docker now injects the internal ML API URL during the Next.js build, preventing `/v1/*` rewrites from being baked with the loopback fallback. Docker Compose no longer supplies a shared default governance token; an unset token leaves governance endpoints fail-closed.
- Task 2 complete: material facts extracted from a conversational/voice entry require citizen confirmation before eligibility evaluation; browser-flow privacy language now avoids an absolute provider-wide claim.
- Task 3 complete: `npm test` passed (9 tests), `npm run typecheck` passed, and `npm run build` generated a production build successfully.
- Known follow-up: Next.js 16 reports that React 18 support is deprecated and will be removed in Next.js 17; schedule a separately-tested React 19 upgrade before that migration.
