# Repository instructions for AI coding assistants

Read `SKILL.md` and follow it as authoritative. This file is intentionally small so coding agents discover it immediately.

**Before every task:** inspect repository; read `PROJECT_CONTEXT.md`, `TASKS.md`, `DECISIONS.md`, `HANDOFF.md` and `docs/REQUIREMENTS_TRACEABILITY.md`. The user wants working full-stack code, no assumptions disguised as facts, strong test evidence, incremental phases, and smooth context transfer between multiple chats.

**When implementing:** use TypeScript/Node/Express for API, React/Vite/Tailwind for UI, SQLite for persistence, `@google/genai` for Gemini. Choose a Gemini model verified available to the user's API key. Isolate all model access inside `apps/api/src/ai/provider.ts`, configure with `GEMINI_API_KEY` and `GEMINI_MODEL`; do not commit real keys. Route all tool calls through server-side allowlist, RBAC and audit. No arbitrary shell/SQL/HTTP/file modifications.

**When done:** report changed files, commands actually run, test evidence, unimplemented requirements; update `TASKS.md`, `DECISION_LOG.md`, `HANDOFF.md`. Never mark unfinished tasks complete.
