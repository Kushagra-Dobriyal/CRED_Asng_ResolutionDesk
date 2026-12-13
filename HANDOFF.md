# Cross-chat handoff

**Verified 2026-12-13.** Resolution Desk is runnable in synthetic demo mode. The source assignment PDF was read in full and the five mandatory cases passed at API and browser level.

## Files and history

- `db615d5` preserves the original assignment and build instructions.
- `88fd26f` adds the workspace, app, SQLite sandbox, tests and browser walkthrough script.
- `apps/api/src/` owns sessions, permissions, lifecycle, SQLite, sandbox tools and Gemini planning. Live calls are isolated in `ai/provider.ts`.
- `apps/web/src/` contains the dashboard, requests, knowledge, scenario lab and request workflow views. `packages/shared/src/index.ts` contains shared labels, tool and planner schemas.
- `sandbox/collection-app/src/dashboard.ts` contains the synthetic calculation and candidate functions.
- `tests/workspace.test.ts`, `scripts/browser-smoke.ts` and [evaluation results](docs/EVALUATION_RESULTS.md) document the verification. The [silent demo](docs/demo/resolution-desk.webm) shows all five scenarios.

## Verified commands

`npm install --no-audit --no-fund`, `npm install --save-dev playwright --no-audit --no-fund`, `npm run seed`, `npm run dev`, `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build`, `npm run test:browser`, `npx playwright install ffmpeg`, and `node --import tsx scripts/browser-smoke.ts --record`.

The Gemini check exited with the documented missing-key message. `.env`, generated SQLite data, build output and browser artifacts are ignored. The intentional demo walkthrough is tracked.

## GitHub publication

`git ls-remote --heads` confirmed the authorized repository had zero branch heads before publication. `git remote add origin` set the destination and `git push -u origin main` created `main` from `f72a20b`. The local branch tracks `origin/main`. [Resolution Desk on GitHub](https://github.com/Kushagra-Dobriyal/CRED_Asng_ResolutionDesk)

## Next action for live evaluation

Use a private rotated key in the ignored root `.env`. Run `npm run gemini:check` once to discover available models, set `GEMINI_MODEL`, and rerun to verify structured generation. Set `APP_MODE=live` and repeat the mandatory cases with live reasoning, then add live results to the evaluation. Keep synthetic evidence labeled and record quota/provider errors exactly.

## README verification

Updated `README.md`, `docs/demo/dashboard-evidence.png`, `TASKS.md`, `DECISION_LOG.md`, and this handoff. In a clean clone of `a910b8b`, `npm ci` and `npm run dev` worked without a local environment file. The web page and both health routes returned HTTP 200. `npm run lint`, `npm test` (9 tests), `npm run build`, and `npm run test:browser` (5 scenarios and a mobile check) passed. Only the blank `.env.example` template appeared in the tracked environment file history. `npm audit --omit=dev` reported zero findings. The full audit flagged three development dependencies in the Vitest toolchain.
