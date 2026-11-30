# CivixAI Conversational Assistant PRD

## Core Tasks
- [x] Task 1: Fix Greeting State in `/api/chat` (Never dump scheme cards on "Hii", "Hello", "Namaste").
- [x] Task 2: Implement Multi-Turn Profiling State Machine (Ask qualifying questions when facts are insufficient).
- [x] Task 3: Trigger Scheme Evaluation ONLY when essential citizen facts are present.
- [x] Task 4: Connect Interactive Suggestion Chips to continuous conversational state.
- [x] Task 5: Verify all 7 UPCST synopsis conversational journeys with automated test proof.
- [x] Task 6: Resolve server connection error ('Maaf kijiye abhi server se judne mein takleef ho rahi hai') by unifying `/api/chat` and `getChatbotResponse` into `src/lib/civix-chat-service.ts`.
- [x] Task 7: Implement True Realtime WebRTC AI Voice Architecture (Phase 19).
- [x] Task 8: Build Secure Backend Session Route (`/api/realtime/session`) and Server Tool Executor (`/api/realtime/tools`).
- [x] Task 9: Connect OpenAI Realtime Function Calling directly to Deterministic Statutory Eligibility Engine.
- [x] Task 10: Upgrade `CivixLiveVoiceModal.tsx` for WebRTC peer connections with safe interactive local fallback.
- [x] Task 11: Author and pass comprehensive automated test suite (`tests/phase19-realtime-voice.test.ts`).
- [x] Task 12: Realtime GA API Compatibility verification and Next.js route segregation (`src/lib/realtime-config.ts`).
- [x] Task 13: Accurate UI status state management (`Live AI Voice connected`, `Browser Voice Fallback`, `Text Mode`, `Connecting`, `Reconnecting`, `Microphone permission required`, `Live Voice unavailable`).
- [x] Task 14: Comprehensive citizen journeys validation (Bijnor farmer, UP BTech student, Senior citizen, Small shopkeeper).
- [x] Task 15: Author end-to-end acceptance test suite (`tests/phase20-e2e-acceptance.test.ts`) with 100% test pass proof.
