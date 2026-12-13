# PROMPT 05 — Product manager agent: PRD, approvals, conflicts, tickets, ownership, knowledge (checkpoint 5)

Read project docs and latest code/handoff. This phase turns a vague product idea into a real persisted artifact with version control, approval and trackable engineering work. Do NOT generate a polished PRD filled with made-up targets or silently resolve stakeholder disagreements.

### Requirements interview and product thinking
Scenario: user says "We need AI to improve agent productivity." Model asks about who the agents are, current workflow, task friction, current KPI/baseline, desired outcome, constraints/privacy/compliance, rollout and success criteria. Challenge assumptions about "AI" being the solution; recommend alternatives if evidence warrants. Questions should be adapted to previous answers, not predefined in a static form. Retain factual answers; keep unconfirmed guesses as `UNKNOWN`, never fabricate exact business values.

### Versioned implementation-ready PRD
Persist each PRD version with immutable id/version, creator/changes/version history. Represent: problem statement; impacted personas; background and evidence; scope/in-scope/out-of-scope; functional requirements; nonfunctional requirements; success metrics with baseline and target (or explicitly `TBD`), alternatives with tradeoffs, dependencies/integrations, edge cases, open questions, risks, acceptance criteria in Given-When-Then, status and approval records. Support regenerating draft without overwriting approved versions; diff changes and track old decisions. PRD cannot claim stakeholder-approved until recorded actor-approved current version.

### Conflicting stakeholders
Seed scenario 4 as clearly SYNTHETIC sample: stakeholder A wants full phone numbers in report exports; stakeholder B wants masking. Both distinct authenticated identities. When conflict arises, append both statements to decision history, detect incompatible requirement field, create `conflicts` record with `open` state, flag it in UI-ready API, prevent approval/ticketing for disputed scope; never silently choose newest message. An authorized PM/admin resolves with explicit reason (select/merge/rewrite), creates a new PRD version, auditable original claims preserved. Test stale-version optimistic locking and unauthorized resolution.

### Tickets and ownership
After current approved PRD, decompose into actionable tickets with title, clear implementation detail, acceptance test, dependency, assignee/status, blockers and timestamps. Requester can see progress; PM/engineer can update per role. Track pending approvals, missing facts, follow-up due dates, tasks blocked by other tasks, delivery verification by requester, reopening after rejected resolution. Implement in-app notification/activity feed ONLY unless actual external integration exists; do not say an email was sent without provider send confirmation.

### Knowledge/feedback
Search historical bugs and PRDs before classifying new requests; compute duplicates via safe lexical/token comparison and optional Gemini reasoning, showing candidate/evidence and uncertainty. Store human corrections with link to original wrong decision. Mark knowledge source version/last verified date, prefer newer approved source when contradictory; surface unresolved conflicting docs and ask authority, not silently choose. Use database retrieval; no need to add a heavy vector DB for a tiny sample.

### Server contracts and tests
Implement necessary endpoints from `docs/API_CONTRACT.md`, server validation/auth, idempotency where appropriate, version guards. Tests: incomplete productivity request -> questions/TBD; evolving PRD preserves earlier accepted facts; two stakeholders conflict does not vanish; old PRD can't be approved; requester cannot approve; PM resolution audited; tickets blocked before approval; duplicate classification references evidence; reviewer can reopen unresolved ticket.

### Gate
Run real API integration tests and compile. If live Gemini missing, show tests explicitly using a fake provider and flag actual Gemini demo as blocked. Update task/handoff/known limitations/docs/next prompt `06_FRONTEND_INTEGRATION.md`.
