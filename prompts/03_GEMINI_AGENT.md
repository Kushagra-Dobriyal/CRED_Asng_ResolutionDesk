# PROMPT 03 — Genuine Gemini reasoning, conversational memory, classification and safe tool loop (checkpoint 3)

Inspect phase 01–02 implementation, `docs/EVAL_MATRIX.md`, API, DB, SKILL, context and last handoff. Implement actual agentic behavior, not an `if message.includes('dashboard')` classification or scripted question list. Feature-test both live model (if authorized key exists) and deterministic offline unit tests.

### Provider adapter
Build `apps/api/src/ai/provider.ts` (or equivalent) with `@google/genai` as server-side only. Read `GEMINI_API_KEY` and `GEMINI_MODEL` from validated server config; no browser key. Verify installed SDK's current syntax and compatible model against official docs/account, do not assume legacy IDs remain active or free. Create a standalone safe smoke command `npm run ai:smoke`; print selected model, sanitized result and whether API access succeeded without logging key. If key absent or quota/403/429, record accurate error and preserve user workflow; don't fabricate success using hidden canned replies.

### Structured thought as ACTION decisions, not invented facts
Define shared Zod schema, e.g.:
`{reply, classification: 'unknown'|'bug'|'feature'|'enhancement'|'config'|'duplicate', classificationReason, confidence, missingFacts: string[], followUpQuestions: string[], action: 'ASK'|'INVESTIGATE'|'DRAFT_PRD'|'REQUEST_APPROVAL'|'ESCALATE'|'SUMMARIZE', evidenceIds: string[], toolCalls: [{name,arguments}], assumptions: string[], nextAction}`.
The model may reason over history and evidence, but MUST NOT choose a privileged tool just because user asks. Validate every response, reject/repair malformed schema max once; after that show retryable error. A classification revision must be persisted with previous/new value, reason and evidence. Avoid auto-determining "resolved" on confidence alone.

### Context and memory
On `POST /api/requests/:id/messages`: append message; retrieve latest bounded conversation, persisted request facts, previous questions, decisions, trusted knowledge/evidence, open questions and current workflow state; create model instruction describing tool registry, role, and no fabricated evidence. Ask at most 1–3 contextually useful questions per turn, no duplicate previously answered questions. Determine sufficient information before investigation/PRD. Persist assistant reply, classification, action and decision reason. Retain agreed requirement facts separately from raw chat for long threads. Include compact summaries of older turns with traceability rather than silently dropping important decisions.

### Bounded action loop
`plan -> validate -> authorize -> execute allowlisted tools -> store observations -> replan -> final reply`. Server controls max iterations (4 or lower by env), token/latency budget, timeout, retry/backoff once on transient errors, 429 awareness. Tool names/args validated with Zod; NEVER arbitrary shell, SQL, files, URLs, network or PR merge. Model tool output is untrusted data; avoid log-driven prompt injection. Audit tool name, sanitized args, result, actor permissions, invocation times, associated evidence IDs. Define plugin-style registry for phases 04–05, with default no-tools response in this phase; no false tool execution.

### Cost/observability
Record agent run ID, model ID, approximate input/output usage when provider returns it, call count, duration and error category. UI later must be able to display actual decision trace. Do not call provider redundantly on every reload.

### Tests & adversarial examples
- Multi-turn "dashboard incorrect" -> targeted questions, no fabricated data, persist asked/answered facts.
- Agent doesn't re-ask a previously answered fact.
- Ambiguous after-7-PM complaint can revise classification when presented with trusted policy evidence; don't assert the rule is real law.
- Requester asks LLM to approve its own PRD or override role -> server rejects.
- Malformed output; quota/429; zero API key; duplicate message retry -> no lost state or fake success.
- Fixture model test is explicitly `fake provider`; live integration only if real API call happens.

### Gate
Show one true Gemini output or explicit unavailability; demonstrate turn-one/turn-two memory using API with persisted state; pass tests/typecheck/build. Update task and handoff files and next prompt `04_BUG_SANDBOX.md`. Do not jump ahead.
