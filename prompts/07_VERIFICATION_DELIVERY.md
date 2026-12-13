# PROMPT 07 — Final hardening, five scenario evaluation, reproducible delivery (checkpoint 7)

You are QA lead and release engineer. Do not write a celebratory report before testing. Read the actual assignment PDF, all project context, known limitations, source and pending tracker, then run reproducible end-to-end verification with a fresh seeded database. No pre-filled pass statuses.

### Required verification matrix
1. Ambiguous dashboard incorrect -> AI asks context -> evidence from actual sandbox APIs/rows/logs/source -> classification -> root cause/hypothesis -> safe patch/test/PR draft or honest escalation.
2. AI productivity -> clarify real business goal -> versioned PRD, assumptions clearly marked, alternatives, acceptance, meaningful metrics TBD where unknown -> approval -> tickets only after approval.
3. Calls after 7 PM -> initial bug hypothesis, policy/context investigation, revision to config/intentional restriction WHEN supported by sandbox evidence, no unauthorized bypass.
4. Contradictory stakeholders -> original identities and claims preserved, conflict state visible, approval blocked, human resolution creates newer version with audit.
5. Failed fix -> test genuinely returns failure, error captured, patch not marked merged, model re-evaluates or transparently escalates, remains auditable.

For each: run actual API/browser flow or executable integration test; record exact command, scenario ID, fixture inputs, observed output and pass/fail in `docs/EVAL_RESULTS.md`. Add at least 3 unseen-input tests, malformed Gemini schema, 403/429/quota failure, malicious log prompt injection, SQL/path traversal, unauthorized role, stale PRD approval, repeat requests, interrupted model call, missing env. State whether tests use real provider or fake provider. Do not claim real AI behavior based only on deterministic fixtures.

### Full-stack release checks
- `npm ci` from locked dependencies (or document equivalent), `npm run seed`, `npm run dev`, `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build`; add helpful scripts if needed, fix errors.
- Fresh checkout/setup reproduce database and seeded demo without stale local artifacts.
- Inspect frontend in browser at desktop/mobile sizes when tooling allows and test all important controls; no buttons that claim success without backend state.
- Confirm client does not bundle Gemini key; local `.env` ignored, no leaks in git, logs or README. Sessions/roles verified server-side. Tool registry no arbitrary shell/SQL/URL; path traversal blocked; no unauthorized production modifications.
- Gather time per scenario and model usage/call counts when provider exposes; write honest evaluation results and limitations. Use failure injection to verify recovery.
- Meaningful commit history with separate changes by feature if Git configured, not one fake retroactive history; no force push, no external deployment without permission. A real GitHub PR requires actual authenticated remote + confirmed PR URL. If not available, mark in-app PR draft only.

### Required deliverables
A working **deployable** local application with frontend/backend and setup commands; meaningful source history; architecture/design and diagrams (Mermaid acceptable), sample bug sandbox, evaluation framework plus actual results, setup/run instructions, a script + shot list for a short demonstration video, and honest known limitations. Create `docs/DECISIONS_EXPLAINED.md` summarizing tradeoffs for live interview. If you have the ability to record, only say video was produced when verified; otherwise give precise recording steps and mark the video as still user-owned/outstanding. Dockerfile/compose optional if time and actually tested.

### Output format
A table for each required scenario (`PASS / PARTIAL / FAIL / BLOCKED`) with evidence/command; a table of required deliverables (`DONE / NOT DONE / PARTIAL`); a list of unfixed blocking issues; exact startup steps; feature/demo video script; current commit hash. Never say 'complete' with failures unresolved. Update `TASKS.md`, `HANDOFF.md`, `DECISION_LOG.md`, `docs/KNOWN_LIMITATIONS.md`, `docs/EVAL_RESULTS.md`.
