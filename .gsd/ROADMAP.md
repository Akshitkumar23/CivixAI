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

## Authoritative chat-results correction

- [x] Task 12 — Prevent local heuristic scheme cards from rendering in chat.
  - Completed: Chatbot now drops `evaluatedSchemes` returned by `/api/chat`; only the FastAPI/session-backed Recommendations page may render authoritative scheme cards.
  - Verify: `npm run typecheck`, `npm test`.
- [x] Task 13 — Close the existing-profile confirmation bypass in chat intake.
  - Completed: A Flow-first intake always returns a confirmation/backend-handoff step with no local scheme cards, including saved-profile rechecks.
  - Verify: `npm test`, `npm run typecheck`.
- [x] Task 14 — Verify profile diversity and authoritative result routing.
  - Completed: An independent seeded-database test confirms completed farmer and student profiles return non-empty FastAPI results with distinct top ranked scheme IDs and profile-specific differences.
  - Verify: `python -m unittest services.ml_api.tests.test_voice_recommendations`.

## UI simplification

- [x] Task 15 — Simplify landing voice entry and help content.
  - Completed: landing copy, voice composer, and help modal now present a single compact Flow path; browser mic remains available as a concise fallback.
- [x] Task 16 — Simplify chatbot presentation without changing the backend contract.
  - Completed: the chat uses a compact Flow row and collapsible alternate-input controls while retaining confirmation, provenance, and session-backed results.
- [x] Task 17 — Run UI regression quality gate.
  - Completed: Node tests, TypeScript, production build, and whitespace checks pass.

## Interaction and mobile repair

- [x] Task 18 — Make Flow entry and responsive layout visibly usable.
  - Completed: Flow entry scrolls/focuses the actual text field; browser microphone begins dictation in one tap; narrow screens prioritize the composer and use compact header/chat controls.
  - Verify: `npm test`, `npm run typecheck`, `npm run build`.

- [x] Task 19 — Trial browser dictation for primary voice input.
  - Superseded: browser speech recognition was removed in favor of the requested Flow-only experience.

## Flow-only experience

- [x] Task 20 — Remove browser dictation and provide a complete Flow setup path.
  - Completed: browser-microphone controls are removed; the Flow setup guide covers installation and platform-specific activation, while the Flow button focuses the destination field for Flow to insert text.
  - Verify: `npm test`, `npm run typecheck`, `npm run build`.

- [x] Task 21 — Make Flow field focus synchronous.
  - Completed: the Flow action now moves focus and cursor into the textarea on mouse-down, before the click completes, preventing the Flow shortcut from targeting the button instead of the form.
  - Verify: `npm test`, `npm run typecheck`, `npm run build`.
