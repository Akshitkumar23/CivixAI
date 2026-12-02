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
