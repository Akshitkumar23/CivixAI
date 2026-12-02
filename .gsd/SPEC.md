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
