# PROMPT 06 — Entire connected React frontend (checkpoint 6)

Read repo state, backend contracts, demo matrix and last handoff. BUILD polished usable screens that call real backend routes; no pretend functionality, isolated mock lists or dead buttons. Keep existing API stable or jointly change client+server+tests.

### User journeys and pages
A. Login/role demo: clear `Synthetic demo users` label; server session verification, role badge, logout, protected routing. Never derive authorization from UI role selector only.
B. Dashboard: active requests count, awaiting-info, investigating, blocked, approvals, escalations, response/decision trace metrics from real persisted API; create-request button; recent activity.
C. Requests inbox: search/filter by status/kind/owner; list cards/table and empty state, timestamps, status icons; create a natural-language issue.
D. Request detail as primary interface: chat history with sender/date, input and send, loading/cancel/error/retry without duplicate messages, contextual question suggestions, current classification with reasoning/confidence/revision timeline, status, evidence references, tool execution timeline and links to source detail. Persistence after refresh.
E. Investigation panel: expected vs actual, source/log/DB/API evidence with `synthetic` labels, proposed root cause, patch diff/review state, test suite results with pass/fail, escalation summary.
F. Product panel: versioned PRD view/edit/revision diff, acceptance criteria, open questions, impact metrics, approval actions gated by role/version, conflicting claims side-by-side with resolution and original sources, engineering tickets/ownership/blockers/follow-up list.
G. Knowledge and audit: searchable past issues and policy docs with source trust+version; activity log and human feedback controls.
H. Demo/evaluation: FIVE explicit scenario launch controls; a reset fixtures action restricted to demo admin, test-failure injection explicit, scenario help text explaining synthetic data and expected observable outcome, evaluation status list (actual test results, never a fake green checklist).

### UI quality requirements
Clean professional responsive design usable at 1366px and phone width; accessible forms, semantic labels, focus handling, keyboard navigation, contrast; loading/empty/error states; inline notifications and confirmation for destructive resets. Tailwind; choose small component set instead of enormous UI library. Share runtime types and API client; single fetch abstraction with consistent auth, timeouts and error envelopes; avoid placeholder buttons. Distinguish model thinking/action decisions from model internal reasoning—show a concise auditable decision summary, not hidden chain-of-thought.

### End-to-end checks
Log in requester -> create request -> messages -> reload -> unchanged transcript. Trigger scenario 1 and see true evidence/test results; scenario 2 has draft PRD and pending approval, PM role approval gives ticket; scenario 3 correction and policy source; scenario 4 conflict version; scenario 5 failed tests and escalation. Verify all demo actions and role gates actually call API. If real model key unavailable, show visible error and a clearly marked `fixture demo` mode, not invisible fallback.

### Gate
Run build/typecheck/tests plus browser smoke if browser available; inspect screenshots for overflow and broken interactions. List each page/button that works and anything not implemented. Update `TASKS.md`, `HANDOFF.md`, `DECISION_LOG.md`, limitations; next `07_VERIFICATION_DELIVERY.md`.
