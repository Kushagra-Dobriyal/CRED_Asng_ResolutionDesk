# PROMPT 09 — Start a new independent coding chat (paste FIRST in every new thread)

You are joining an ONGOING coding project, NOT a new one. The working repository already contains code and persistent task state. Before producing suggestions or touching files:
1. Read `docs/source/AI_Engineering_Assignment_2026-27.pdf` and `AGENTS.md`, `SKILL.md`, `PROJECT_CONTEXT.md`.
2. Read `TASKS.md`, `DECISIONS.md`, `DECISION_LOG.md`, `HANDOFF.md`, `docs/KNOWN_LIMITATIONS.md` and docs for the feature I assign. These are the authoritative state; prior chat summaries are not.
3. Inspect real code, latest commit, current branch and uncommitted changes. Do NOT recreate or overwrite finished parts, nor mark incomplete tasks as done.
4. Run `npm run typecheck` and the most relevant existing tests to establish baseline, or say which prerequisite prevents that. Confirm real working behavior, not claims.
5. Ask any truly blocking questions in one concise batch and do all independent work without waiting for nonblocking answers. Secrets stay in server `.env`, never chat; company rules, log access, PR and deployment permission cannot be invented.
6. Reply with a brief `CURRENT STATE` (implemented vs outstanding), `BLOCKERS`, and `PLAN FOR THIS FEATURE`, then execute the NEXT PHASE I specify, editing actual files.
7. Keep API/contracts consistent, implement real endpoints/UI/evidence/audit/tests, restrict AI tool privileges, do not invent outcomes.
8. On finishing, run relevant tests/build, show exact evidence, update `TASKS.md`, `DECISION_LOG.md`, `HANDOFF.md`, `docs/KNOWN_LIMITATIONS.md`, and make meaningful safe Git commit if possible. Leave accurate instructions for NEXT CHAT.

The next specific prompt I will send is one of `01`–`07`, or `08_FAILSAFE`. Respect its exact acceptance gates. If no prompt is specified yet, first report state and ask which outstanding phase to own.
