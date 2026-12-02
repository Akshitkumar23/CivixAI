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

## Wispr Flow-first refinement

- [x] Task 4 — Create a truthful Flow-first policy and test contract.
  - Completed: added primary Flow setup, declared input routes, accessible fallbacks, and a guard against unverifiable Flow claims.
  - Verify: `npm test`, `npm run typecheck`.
- [x] Task 5 — Make the landing composer and onboarding visibly Flow-first.
  - Completed: the landing experience now starts with Flow setup, clearly distinguishes the browser mic accessibility fallback, and accurately discloses that a web page cannot verify whether Flow is active.
  - Verify: `npm run typecheck`.
- [x] Task 6 — Preserve declared input-route provenance in the chat journey.
  - Completed: Chat defaults to a Wispr Flow-first route, labels browser mic and keyboard as fallbacks, persists the citizen-declared route, and passes it as non-verified request metadata.
  - Verify: `npm run typecheck`.
- [x] Task 7 — Run the integration quality gate.
  - Completed: Flow-first policy tests, existing eligibility tests, TypeScript checking, production build, and diff whitespace checks passed.

## Hackathon end-to-end recommendation path

- [x] Task 8 — Persist confirmed, non-verified voice provenance in FastAPI recommendations.
  - Completed: FastAPI rejects unconfirmed voice profiles, persists confirmed dictation as user-confirmed rather than document-verified, and returns safe declared-route provenance.
  - Verify: `python -m unittest discover -s services/ml_api/tests -p test_*.py`.
- [x] Task 9 — Add a validated Next voice recommendation BFF route.
  - Completed: `/api/voice-recommend` rejects unconfirmed/invalid provenance, forwards only citizen-confirmed profiles to FastAPI, and exposes backend failures without fabricated matches.
  - Verify: `npm test`, `npm run typecheck`.
- [x] Task 10 — Hand confirmed chat facts to actual backend recommendations.
  - Completed: confirmed Flow/chat facts call the voice recommendation BFF with user-declared route metadata and navigate only when a backend `session_id` is returned; failures keep the existing confirmation available for retry.
  - Verify: `npm run typecheck`.
- [x] Task 11 — Run real API and application integration verification.
  - Completed: confirmed Flow profile returned a FastAPI session and ranked schemes through the Next BFF; the session-backed recommendation route displayed cards; unconfirmed voice profile returned HTTP 400.
