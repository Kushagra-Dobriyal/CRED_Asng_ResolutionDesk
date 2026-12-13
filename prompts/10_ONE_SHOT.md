# PROMPT 10 — One-agent end-to-end execution (alternative to phased chats)

**Use THIS instead of prompts 01–07 if one coding agent has reliable long execution and repo access.** Read and obey all of `00_START_HERE.md`, `AGENTS.md`, `SKILL.md`, `PROJECT_CONTEXT.md`, `TASKS.md`, `HANDOFF.md`, the 6-page assignment PDF and all `docs/` before writing code. You are responsible for editing all actual source code and verifying its behavior. You must not return just a plan, snippets or a grand-looking non-working scaffold.

Mission: build complete, runnable **Autonomous AI Product & Engineering Agent** using Node.js/Express/TypeScript API, React/Vite/Tailwind UI, SQLite persistence, Gemini via `@google/genai` backend only, authenticated demo RBAC, Zod validation, tracked audit/evidence and tests. The project is for a rapid demo today; focus on quality of a working end-to-end vertical slice. If some requirements cannot be verified or finished, label them honestly in project tracker and known limitations.

### Execution order and acceptance gates (perform, not just describe)
1. **Foundation:** runtime/repo inspection, npm workspaces, `.env.example` secrets, health API, UI calling API, scripts, Git hygiene, health smoke check, typecheck/build/test. Update tracker.
2. **Persistence & auth:** SQLite schema/migrations/seed for synthetic collection domain, user sessions with server-side RBAC, requests/messages/audit/evidence/decisions/agent/tool runs, PRD versions/conflicts/approvals/tickets/followups/knowledge/feedback. Validate API, unauthorized paths, persistence after restart. Update tracker.
3. **Gemini AI agent:** read `GEMINI_API_KEY`, configurable model; adapt to SDK/docs/account capability, real live smoke if key exists; dynamic question asking/classification revisions based on history + tool evidence, bounded step/tool loop with Zod schema, safe errors/timeout/429 handling, no unbounded autonomy. Never pass an API key to browser. Update tracker.
4. **Bug sandbox:** implement actual synthetic collection service/logs/DB/source and reproducible wrong-total bug; model can query only allowlisted tools; evidence-driven root-cause analysis; bounded candidate patch/diff, allowlisted tests, human review; no production writes. Scenario 3 uses clearly labeled sample 7 PM policy and classification correction. Scenario 5 deliberate failing tests -> record, reject unsafe patch and escalate. Update tracker.
5. **Product/ownership/knowledge:** contextual PRD with TBD unknowns, alternatives, metrics/acceptance; versioned changes, approval, tickets and blockers; scenario 4 genuine contradictory claims by separate actors preserved as visible conflict and blocked approval; knowledge search/dedup/feedback, in-app follow-up and reopen. Update tracker.
6. **Frontend:** all real flows: demo login, dashboard, requests/inbox, chat, classification/evidence/run trace, bug investigation/test/diff, PRD revisions/approval/conflicts/tickets, audit, knowledge and five scenario launch controls. Responsive UI with loading/empty/error states; no dead buttons. Update tracker.
7. **Hardening and delivery:** run 5 end-to-end scenario tests + negative tests; test live Gemini or explicitly say blocked; `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build`, manual/browser smoke when possible; fix errors before concluding. Produce setup, architecture diagrams, evaluation framework and actual results, decisions/tradeoffs, demo video script, honest known limits, meaningful commits. No fictional PR URL/deployment/video. Update tracker.

### Iteration protocol
At each gate run commands and capture actual stdout/status. Fix current phase before advancing. Ask me only blockers that require my access/permission/secret (in one question batch; never ask for keys in chat); for other decisions make sane engineering choices recorded in `DECISION_LOG.md`. If tool session can continue, proceed to next phase without asking 'should I continue?' unless permission-dependent. If execution budget ends, stop at coherent passing gate, update handoff accurately and specify first undone subtask.

### Examples that must be LIVE-supported, not only responses hardcoded to exact wording
- A report of mismatched collection numbers asks clarifying questions then inspects controlled data/log/source, produces evidence-linked decision and reviewed fix or escalation.
- A request to use AI to improve agents' productivity asks for workflow, baseline, KPI, user groups and outcomes before generating PRD; does not invent KPI values.
- After-7-PM calling complaint investigates sandbox's sample policy, handles timezone and corrects classification, does not remove a restriction by default.
- Two stakeholders disagree on a report feature; both original requirements persist; an unresolved conflict blocks approval until authorized decision.
- Proposed bug repair fails actual allowlisted test; system records failure, revisits once and escalates without marking fixed.

### Final answer format, do not omit
- `WORKING COMMANDS`: exact install/seed/start/test and tested results.
- `SCENARIOS 1–5`: PASS/PARTIAL/FAIL with evidence/test links or paths.
- `FEATURES`: actual implemented / partially implemented / not implemented, no embellishment.
- `SECURITY`: access controls, safe tools, secrets handling, unsupported deployment/production caveats.
- `FILES/COMMITS`: key files, branch/commit hashes only when actual.
- `BLOCKERS`: exact input/credential needed; remaining work and limitations.

**Important:** Implement everything you can, but do not assume paid API access, legal policies, production data, GitHub remote, approval or deployed infrastructure. The source PDF's seven-calendar-day expectation is broader than a reliable 90-minute implementation; prioritize a demonstrable slice and be explicit about tradeoffs.
