# CivixAI reliability and WhisperFlow hardening

## Goal

Make the existing voice-led discovery journey more dependable without adding speculative dependencies:

1. Ensure the frontend-to-ML API routing works in Docker and local development.
2. Improve WhisperFlow dictation continuity and privacy messaging using existing browser capabilities.
3. Preserve and extend automated coverage for the changed behavior.

## Constraints

- Reuse the existing Next.js, browser speech-recognition, and FastAPI architecture.
- Do not record or persist voice audio.
- Do not claim eligibility is final approval.
- No new third-party packages.

## Wispr Flow-first refinement (2026-12-02)

### Research-backed product intent

- The Scaler × Wispr brief asks for a voice-first tool where voice is the main way in, built hands-free with Wispr Flow.
- Wispr Flow inserts dictated text into any focused field and does not provide a trustworthy browser signal that it is installed or active.
- CivixAI must therefore make the Flow-dictation journey primary, while labeling browser mic and keyboard/form use as accessible fallbacks. It must never claim that Flow is connected, detected, or mandatory for citizens.

### Implementation packages

1. **Flow-first policy and test contract**
   - Target: `src/lib/flow-first.ts`, `tests/flow-first.test.ts`.
   - A pure, testable policy that defines truthful labels, onboarding steps, and input-route semantics.
   - Verify: `npm test`.
2. **Primary landing composer and onboarding**
   - Target: `src/components/voice/WisprFlowComposer.tsx`, `src/components/voice/WisprFlowGuideModal.tsx`, `src/components/landing/HeroSection.tsx`.
   - Flow is the primary CTA and focused-field route; browser mic is an explicit accessibility fallback.
   - Verify: `npm run typecheck`.
3. **Chat handoff and session route provenance**
   - Target: `src/components/Chatbot.tsx`.
   - Surface a Flow-first setup path and retain user-declared input route without asserting Flow detection.
   - Verify: `npm run typecheck`.
4. **Integration quality gate**
   - Verify: `npm test`, `npm run typecheck`, `npm run build`, `git diff --check`.

## Hackathon end-to-end recommendation path (2026-12-02)

### Acceptance flow

```text
Wispr Flow transcript → citizen confirms material facts → Next voice BFF
→ FastAPI /v1/recommendations → persisted user-confirmed provenance + session
→ ranked backend schemes → recommendation page using session_id
```

### Non-negotiable rules

- No unconfirmed voice profile may invoke recommendation evaluation.
- User-supplied voice facts are `user_confirmed`, never document-verified or Flow-verified.
- Backend recommendation results must replace, not be mislabeled as, local heuristic results after confirmation.
- If the backend is unavailable, the UI must surface that failure and must not fabricate results.

### Implementation packages

1. **FastAPI provenance contract and persistence**
   - Target: `services/ml_api/routes/v1_router.py`, any strictly necessary database migration/helper, backend integration tests.
   - Extend recommendation requests with non-verified input provenance and confirmation; persist accepted facts accurately; reject unconfirmed voiced input.
2. **Next backend-for-frontend voice route**
   - Target: `src/app/api/voice-recommend/route.ts`, API contract tests.
   - Validate confirmed input and proxy the exact contract to FastAPI.
3. **Chat-to-backend recommendation handoff**
   - Target: `src/components/Chatbot.tsx`.
   - After confirmation, call the BFF, route to `/recommendations?session_id=...`, and show failure explicitly.
4. **Real integration verification**
   - Start FastAPI, exercise a known farmer profile against `/v1/recommendations`, then exercise the Next BFF and confirm non-empty ranked schemes.

## Authoritative chat-results correction (2026-12-02)

The chat intake service contains local, scenario-specific heuristic recommendations. It must never render those as authoritative scheme cards. The chat may collect/clarify facts only; confirmed profiles must navigate to the FastAPI session-backed recommendation results. A recheck with existing facts must still require confirmation before any recommendation evaluation.

## UI simplification (2026-12-02)

Keep the Flow-first product behavior but remove explanatory clutter. The UI should present one primary action, keep fallback mechanics compact, and move technical/privacy explanations into the help modal. Preserve confirmation and backend handoff behavior unchanged.
