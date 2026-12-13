---
name: autonomous-ai-product-engineering-agent
version: 1.0
purpose: Build and verify the assignment's autonomous AI product and engineering agent in multiple coding chats.
---

# Skill: Build an autonomous, auditable full-stack engineering agent

## Activation
Apply these rules for EVERY coding task in this repository. Read `AGENTS.md`, `PROJECT_CONTEXT.md`, `TASKS.md`, `DECISIONS.md`, `HANDOFF.md`, `docs/REQUIREMENTS_TRACEABILITY.md`, and the actual assignment PDF first. Quote file paths in your completion note. If unable to read the PDF, say so and rely on the traceability transcription, explicitly marking that limitation.

## Non-negotiable working protocol
1. **Inspect first**: enumerate existing repository files, package scripts, version, git status and latest commit before editing. Never destroy user changes.
2. **Ask when blocked**: ask all truly blocking questions together in a short batch, with reason and safest default. Do not silently invent organizational policies, credentials, actual logs, service availability, GitHub access, user approval, or successful tests. Record every provisional architectural decision in `DECISIONS.md`. Continue independent work where possible.
3. **Implement, do not narrate**: edit real files, run commands, resolve errors, and show evidence. If tool execution is unavailable, state that code remains unverified.
4. **Small vertical increments**: compile/test after every milestone. No empty page/placeholders presented as completed features.
5. **Contracts first**: align API routes, Zod schemas, SQLite schema, and UI calls. Share types via `packages/shared` if implemented.
6. **Agentic but bounded**: Gemini proposes structured plans; server validates Zod, applies policy, executes only allowlisted tools, stores each tool invocation and outcome, reconsiders based on observations. Guardrails are deterministic; decisions are dynamically model-generated from evidence.
7. **No fake autonomy**: never claim to have reproduced a bug, accessed logs, run tests, opened a GitHub PR, or deployed unless the action really occurred. Simulated evidence is marked `sandbox / synthetic`.
8. **Security**: never execute arbitrary LLM-generated shell commands, SQL, file paths or HTTP endpoints. Sanitize secrets from logs. Explicit human approval for any write action outside the dedicated toy sandbox; no production writes. RBAC checked server-side, not only UI.
9. **State persists** across refreshes and chats through SQLite; in-flight workflow state, follow-ups, approvals, conflicts, audit entries, evidence references, version numbers and knowledge source timestamps must be saved.
10. **Failure behavior**: if Gemini fails/rate-limits/returns invalid JSON, show a truthful retry/error state, keep existing data, audit incident, and allow retry. Deterministic fixtures can be used *only* when explicitly called sandbox demo mode.
11. **Quality**: after each code change, run the most relevant typecheck/lint/tests/build and a smoke test; document commands/output. Never fabricate results.
12. **Always hand off**: update `TASKS.md` with [x]/[ ] status and evidence, `DECISION_LOG.md` with why, `HANDOFF.md` with files changed, tests, blockers, next exact step. Only then conclude.

## Core requirement coverage
A: contextual elicitation and memory; B: revisable classification bug/feature/enhancement/config/duplicate; C: sandbox log/API/DB/source investigation → root-cause evidence → safe proposed patch/tests → reviewable PR or PR draft → escalation; D: evolving PRD/acceptance criteria/metrics/approval/tickets; E: ownership/status/follow-ups/blockers/reopen/audit; F: historical knowledge/dedup/feedback/conflicts/dated sources; G: safety/RBAC/observability/failure handling/evaluations/cost awareness.

## Agent output schema concept
For each AI reasoning turn, validate a schema with `message`, `intent`, `classification` (including `unknown`), `confidence`, `reason`, `missingFacts[]`, `questions[]`, `decision` (`ASK|INVESTIGATE|GENERATE_PRD|APPROVAL|ESCALATE|RESPOND`), `toolCalls[]` (allowlist only), `evidenceIds[]`, `assumptions[]`, `suggestedNextStep`. The schema is a contract, not a hardcoded decision tree. Refuse to execute a plan until validation and authorization pass. Store classification revisions and prompts/results audit (redacted).

## Definition of done for any feature
- A real backend route and/or executable agent tool exists.
- Frontend uses actual endpoint, renders loading/errors/empty and evidence states.
- DB state survives restart.
- Authorized and unauthorized tests pass; no arbitrary commands or writes.
- At least one success and one failure-case automated test exists.
- `TASKS.md`, `HANDOFF.md`, and limitations reflect observed reality.

## Live demo priorities
Five scenarios in `docs/EVAL_MATRIX.md` must be runnable without private credentials except Gemini key. Show real model reasoning under normal mode and clearly labeled offline sandbox examples under demo fallback. Unseen inputs must not be forced into scripted responses.

## If instructions conflict
Assignment PDF > security/non-destructive rules > this skill > project context > per-phase prompt. Ask for clarification about genuine ambiguity; document safe defaults only as **proposals**, not confirmed facts. When deadline threatens, narrow scope and disclose limitations instead of fabricating completeness.
