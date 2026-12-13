# PROMPT 04 — Autonomous investigation, sandbox patch, tests, failure recovery (checkpoint 4)

Read all repository instructions, demo scenario matrix and handoff. Build a *genuine controlled investigation* of the included synthetic collection application, connected to the Gemini tool registry from phase 03. Avoid fake evidence from prose-only LLM responses. Do not access or modify any actual third-party/production system.

### Build local sample application and reproducible bug
Under `sandbox/collection-app` create a tiny Express/local service or pure calculation functions and a dataset generating daily collection totals by branch, status and date. Introduce a DOCUMENTED bug (e.g. duplicated settled transactions or timezone/status mismatch) that can be reproduced. Seed logs, timestamps, expected-vs-actual examples and a reference spec. Do not pretend a compliance policy is known outside this synthetic sample. The bug must be traceable from actual code/test fixture, not a prewritten model answer.

### Tools: actual reads, controlled writes
Create Zod-validated allowlisted tool registry:
- `get_sandbox_schema`: list allowed tables/fields and semantic descriptions.
- `read_sandbox_logs`: filter by request ID, component and time range; scrub secrets.
- `query_collection_summary`: predefined parameterized read query from sandbox SQL, with max rows and no arbitrary SQL.
- `call_sandbox_api`: only fixed localhost route templates/methods; never arbitrary URLs or HTTP clients open to the internet.
- `read_sandbox_source`: allowlisted repo-relative source paths, canonicalized to avoid traversal.
- `search_known_issues`: retrieve versioned knowledge with evidence/source timestamps.
- `run_sandbox_test`: allowlisted named Vitest scenario IDs, timeouts, captured exit status; not a model-crafted command.
- `propose_sandbox_patch`: produce immutable bounded diff or safe file patch under sandbox only, visible to reviewer, NOT applied to production. Human approval for application. Optional: isolated branch/working tree, and optional real GitHub PR only with user's connector/repo permission.
- `escalate_issue`: persist a ticket/report including tried actions, evidence, uncertainty, test result.
All tools verify server-side role, request ownership and allowed paths, and audit each call. There is NO generic `execute_command` exposed to model.

### Execute required bug scenarios
A. "The collection dashboard is showing incorrect numbers." Agent asks for metric, period, branch and expected/actual if missing; after answers inspect controlled data + logs/API/source, cite evidence IDs in UI-ready response, explain candidate root cause and test fix. Maintain honest status: proposed, verified in sandbox, awaiting review, escalated; never "production fixed".
B. "The system is not allowing agents to call customers after 7 PM. Please fix this." Agent investigates seeded, dated synthetic `calling_hours_policy`, checks timezone, any exceptions and actor permission. Correctly reclassifies initial bug hypothesis to deliberate config/restriction if evidence supports it. Does NOT bypass restriction or treat sample rule as a legal fact.
C. Failed fix. Add deliberate `--fixture=fail` injection/admin-only scenario, ensure a submitted candidate fails relevant named tests, capture logs, reject or rollback candidate, revisit hypothesis once and escalate with precise failure details. Never claim PR created or fix merged after failure.

### Recovery and reviewability
Store evidence with source/timestamp/version and references, tool runs, patch attempts and decision revisions. Allow re-running a specific test and viewing diff. A patch must not overwrite arbitrary existing code; save draft or isolate modifications. Include a human `approve proposed diff` review gate; actual merge outside MVP. Test unauthorized patch, traversal, SQL injection, malicious log instructions and test execution timeout.

### Gate
Demonstrate actual sandbox evidence and at least one passing diagnostic test, failure-injection test and final escalation status; run tests/build/typecheck. Update `TASKS.md`, `HANDOFF.md`, `DECISION_LOG.md`, `docs/KNOWN_LIMITATIONS.md` and next `05_PRD_OWNERSHIP_KNOWLEDGE.md`.
