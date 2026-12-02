# Roadmap

- [x] Task 1 — Audit and fix BFF/API routing and feedback contract.
  - Target: `docker-compose.yml`, API route files, targeted tests.
  - Completed: Docker build receives the internal ML API address; governance token has no shared default and remains fail-closed when unset.
  - Verify: static Compose/Dockerfile configuration checks.
- [x] Task 2 — Strengthen WhisperFlow dictation lifecycle and user-facing consent/privacy language.
  - Target: chat orchestration, voice guide UI, and tests.
  - Completed: material facts need explicit citizen confirmation before eligibility evaluation; browser-flow privacy text is precise.
  - Verify: targeted tests, typecheck.
- [x] Task 3 — Integration quality gate.
  - Target: test suite and build only.
  - Completed: all tests, typecheck, and production build passed.
  - Verify: `npm test`, `npm run typecheck`, `npm run build`.
