# Project context: Autonomous AI Product & Engineering Agent

## Primary source
`docs/source/AI_Engineering_Assignment_2026-27.pdf` is the authoritative 6-page problem statement. Assignment says **7 calendar days**; user's personal speed target is approximately **90 minutes for the first working MVP**, aiming for **5 PM today**. These are different goals: deliver a substantial demo today; do not falsely claim full production readiness.

## Problem
Business users report underspecified problems: incorrect collection dashboard, messaging failures, slow dialer, report downloads, productivity improvements. AI must reduce PM/engineering manual back-and-forth and own the resolution process.

## Six capability families (PDF pp. 1–3)
- **A Requirement gathering** — intent, missing data, contextual follow-ups, challenge assumptions, memory, stop when enough information.
- **B Classification** — bug, new feature, enhancement, config/ops, duplicate; explain and revise.
- **C Bug resolution** — expected/actual, investigation of authorized sandbox logs/APIs/DB/code, root cause, fix proposal, tests, PR for human review, complete escalation; no unauthorized production modifications.
- **D Product management** — business problem/users/impact/alternatives/edge cases → versioned actionable PRD/metrics/criteria → stakeholder approval → tickets.
- **E Ownership** — status/blockers/follow-ups/approvals/progress/requester validation/reopen/audit.
- **F Knowledge** — prior bugs/docs/PRDs/business rules/dedupe/feedback/stale and contradictory sources.

## Technical expectations (PDF pp. 3–4)
Conversation context; dynamic decisions; tools and autonomous execution; persistent memory/workflow; HITL; role-based authorization; observability/audit; error recovery; AI eval/quality; latency and cost awareness. The evaluator may introduce novel cases and failures and ask for workflow changes (PDF p. 5).

## Five mandatory scenarios (PDF pp. 4–5)
1. “The collection dashboard is showing incorrect numbers.”
2. “We need AI to improve agent productivity.”
3. “The system is not allowing agents to call customers after 7 PM. Please fix this.”
4. Two stakeholders disagree about one feature's requirements.
5. Agent proposes bug fix but tests fail, then recovers/escalates.

## Deliverables (PDF p. 5)
Deployable working application; complete source with meaningful commits; architecture; sample bug sandbox; evaluation tests + results; setup; demo video; honest known limitations; decision log.

## Proposed build choices (subject to confirmation/installation)
- Monorepo: `apps/api`, `apps/web`, `packages/shared`, `sandbox/collection-app`.
- Node.js 22+, TypeScript, Express, React + Vite + Tailwind CSS, SQLite, Zod, Vitest + Supertest.
- Gemini through official `@google/genai` SDK. `GEMINI_MODEL` set to a model actually shown in AI Studio for user's key; do not assume model access. Avoid direct browser-to-Gemini calls.
- Persistent SQLite DB with SQL migrations / simple repository abstraction. Prefer simple install over elaborate ORM; check runtime compatibility, log changes.
- In-memory retrieval is NOT sufficient; persist knowledge and history. MVP retrieval via SQLite lexical search + source metadata; embeddings optional, never falsely call it RAG if it is only keyword search.
- Auth: secure server-side session and role enforcement; seeded demo identities should be explicitly labeled demo-only. Roles: REQUESTER, PM, ENGINEER, ADMIN. Do not auto-authorize approvals based on role labels sent in headers.

## Seeded sandbox design (synthetic only)
A local fake collection system with a dashboard API, 5–10 transactions, logs, safe code snippets, a deliberately wrong aggregation, a compliance/config rules table stating the toy system's calls end at 19:00, and fixtures for conflicts/test failure. Actual organization rules or compliance jurisdictions are unknown and must NOT be inferred.

## Success metrics for MVP
- Fully usable UI and backend (not a static mock).
- A single request survives refresh/restart and retains messages, class revision, tool traces and audit.
- Gemini normal-mode agent asks a relevant question and can change its initial classification when evidence changes.
- Sandbox investigation reads actual sandbox data/log evidence; human-reviewed safe patch/test mechanism or reviewable diff; failure injection is exposed.
- PRD generated from user-supplied facts, contains explicit unanswered questions/alternatives; approval tracked, tickets persisted.
- Conflict blocks silent overwrite; approvals preserve version history.
- Five scenario tests/demo paths have evidence; failure modes visible.

## Hard boundaries
Do not connect live enterprise systems or production databases without explicit authorization. Do not run LLM-suggested shell/SQL or modify arbitrary files. No fake deployments, PRs, external notifications or tests. Never embed API keys in frontend.
