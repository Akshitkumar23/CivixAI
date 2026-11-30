# CivixAI Conversational Assistant PRD

## Core Tasks
- [x] Task 1: Fix Greeting State in `/api/chat` (Never dump scheme cards on "Hii", "Hello", "Namaste").
- [x] Task 2: Implement Multi-Turn Profiling State Machine (Ask qualifying questions when facts are insufficient).
- [x] Task 3: Trigger Scheme Evaluation ONLY when essential citizen facts are present.
- [x] Task 4: Connect Interactive Suggestion Chips to continuous conversational state.
- [x] Task 5: Verify all 7 UPCST synopsis conversational journeys with automated test proof.
- [x] Task 6: Resolve server connection error ('Maaf kijiye abhi server se judne mein takleef ho rahi hai') by unifying `/api/chat` and `getChatbotResponse` into `src/lib/civix-chat-service.ts`.
