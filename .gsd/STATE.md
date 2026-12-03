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
- Task 9 complete: confirmed voice profiles now have a dedicated validated BFF route to the FastAPI recommendations endpoint; browser provenance remains citizen-declared and non-verified.
- Task 10 complete: chat confirmation now reaches the real recommendation handoff and does not invent local scheme results when the backend fails.
- Backend audit found the Flow chat still stops at a local heuristic engine. Current phase: implement and verify the confirmed profile → FastAPI session → ranked-scheme handoff under Tasks 8–11.
- Task 4 complete: a dependency-free policy module defines Flow as the primary declared route, retains accessibility fallbacks, and blocks verified/connected/mandatory claims that the web application cannot substantiate.
- Task 8 complete: `/v1/recommendations` now fails closed for unconfirmed voice data and saves confirmed voice facts as user-confirmed, never official/document verified. Seeded backend integration tests pass.
- Task 11 complete: live FastAPI and Next BFF smoke tests produced a real recommendation session and non-empty scheme results for a confirmed Flow profile; unconfirmed voice input was rejected with HTTP 400.
- Audit found local hardcoded chat scenario cards still visible. Current phase: remove those cards and force all recommendation displays through the FastAPI session path.
- Task 12 complete: Chatbot no longer retains local `/api/chat` `evaluatedSchemes`, so its card renderer cannot display local heuristic matches. Guidance and document-checklist responses remain available; authoritative cards remain session-backed on the Recommendations page.
- Task 13 complete: Flow-first chat intake now requires an explicit confirmation/backend handoff even for a complete saved profile recheck, with no local heuristic scheme cards returned before that step.
- Task 14 complete: seeded FastAPI tests now demonstrate profile-sensitive backend ranking: a completed farmer profile ranks PM-KISAN first while a completed student profile ranks a degree scholarship first; each response remains non-empty and has a profile-specific scheme difference.
- UI simplification planned: remove repeated Flow/promotional copy, retain the actual confirmation and authoritative backend handoff.
- UI simplification complete: the primary Flow action is compact, fallback input is available on demand, and implementation details sit in help rather than the main journey.
- Interaction/mobile repair complete: Flow explicitly focuses the dictation field, the browser mic starts on the first action, and primary landing/chat controls fit narrow screens.
- Primary voice repair complete: the first voice action invokes browser speech recognition so citizens can dictate without needing Flow installed; Flow retains its truthful focused-field integration.
- Flow-only revision complete: browser speech recognition has been removed at the user's request; dictation occurs exclusively through the installed Wispr Flow application into the focused CivixAI field.
- Flow insertion repair complete: the form field receives focus synchronously on the Flow button's mouse-down event, with the cursor placed at the end of existing text before dictation begins.
