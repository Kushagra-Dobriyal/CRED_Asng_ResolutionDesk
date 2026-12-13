# PROMPT 01 — Make the executable monorepo + foundation (checkpoint 1)

Read `SKILL.md`, `AGENTS.md`, `PROJECT_CONTEXT.md`, `TASKS.md`, `HANDOFF.md`, and the assignment PDF; obey Prompt 00. This is an IMPLEMENTATION task. Build a running monorepo NOW.

### Exact scope
1. Inspect runtime commands (`node -v`, `npm -v`, `git --version`, `pwd`, `git status --short`, `find`/`dir` as appropriate). Discover existing repository code; **never delete or clobber** it. If Git missing, note blocker and continue code work.
2. Initialize an npm-workspace TypeScript repo: `apps/api` (Express), `apps/web` (Vite + React + Tailwind), optionally `packages/shared` for Zod schemas/types, and `sandbox/collection-app` for later tools. Use strict TypeScript and working workspace imports. Prefer minimal dependencies; avoid installing parallel ORMs or competing state libraries.
3. Implement API `GET /api/health`, CORS restricted to configured web origin, JSON request parsing, request IDs, central safe error handling, environment parsing with Zod; errors must not leak secrets or stack traces to clients.
4. Implement a real frontend that shows product name, navigation structure, and backend health fetched from `/api/health` (not hardcoded). Frontend should be a foundation for request inbox/chat/PRD/agent trace. Use accessible HTML semantic structure and responsive styling.
5. Scaffold SQLite and migrations/seed commands or a self-contained reliable migration approach. Database contents and session secret remain local; avoid committing `.sqlite`. Decide driver after checking OS/Node. Set up Vitest + Supertest for the health route and a minimal component or endpoint smoke test. Add scripts `dev`, `build`, `typecheck`, `test`, `lint`, `seed`. Root commands should work on Windows/macOS/Linux without bash-only dependency.
6. Integrate `.env.example` with a truly configurable Gemini model and key, but DO NOT make Gemini calls in this phase. Build should not fail without a key; health response should truthfully report `aiConfigured:false`.
7. Write a usable README with exact installation and startup steps, ports, API base URL, how to set `.env` privately, and troubleshooting.
8. Read and preserve context/tracker files; update `docs/ARCHITECTURE.md` only where choices differ from blueprint.

### Concrete acceptance checks
- `npm install` succeeds; root `npm run typecheck`, `npm run test`, `npm run build` succeed or include precise unresolved logs and reasons; `npm run lint` is wired.
- Start servers and curl/fetch `GET /api/health`; page renders response from API. Inspect browser where available.
- No fake data on this health check, no key in browser bundle, no exposed `GEMINI_API_KEY` from route.
- TypeScript paths resolve across workspaces without relative import hacks; no infinite dev-script process spawn.
- Test failure modes: server unreachable -> clear UI error; invalid env -> safe explicit error rather than runtime mystery.

### Not in this phase
Don't build the AI logic, real PRDs, GitHub integrations, or decorate empty tabs and mark them finished.

### Handoff
Update `TASKS.md`, `HANDOFF.md`, `DECISION_LOG.md`, `docs/KNOWN_LIMITATIONS.md`; list every created file, runtime command output, git commit if possible, unresolved errors, and the next prompt `02_BACKEND_PERSISTENCE.md`. Do not advance to phase 02 without my go-ahead.
