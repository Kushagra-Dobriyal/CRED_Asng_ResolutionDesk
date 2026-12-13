# Evaluation results · 2026-12-13

The API suite used real Express routes and temporary on-disk SQLite databases. Scenarios ran in explicit offline synthetic demonstration mode. The browser walkthrough used the built Vite assets, the actual Express server and an isolated in-memory SQLite database.

| Scenario | API | Edge | Verified behavior |
|---|---|---|---|
| E1 · Wrong dashboard totals | PASS | PASS | Asked for metric/date, reproduced 1,370 via the dashboard, verified 820 from SQLite, saved logs/source, ran three passing candidate checks and exposed the review diff and verification control. |
| E2 · Agent productivity | PASS | PASS | Clarified proposed AI work, produced a versioned PRD with an unknown baseline/target, prevented unapproved tickets, recorded approval and created two tickets. API also exercised blockers, completion, verification and reopen. |
| E3 · After-hours dialing | PASS | PASS | Revised bug to configuration, cited the current synthetic 19:00 Asia/Kolkata policy and showed the earlier policy as superseded. |
| E4 · Stakeholder conflict | PASS | PASS | Preserved two attributed positions and prevented approval. The API also verified authorized conflict resolution, a new immutable PRD revision and stale-version rejection. |
| E5 · Failed fix | PASS | PASS | Executed two candidate test sets. The first calculated 500 against 820; the second calculated 820 against the injected 900 contract. Stored both results and escalated. |

Additional API tests covered forged roles and origins, denied unsafe tools with audit history, foreign-request isolation, SQLite restart and session persistence, knowledge versions, due follow-ups, duplicate linking, secret redaction and preserved messages after model output/quota failures. The model failure tests stubbed the provider. The mobile Edge run verified a 390×844 viewport, requester login, submission and reload persistence.

## Command outcomes

| Command | Result |
|---|---|
| `npm install --no-audit --no-fund` | Installed workspace dependencies and wrote lockfile |
| `npm install --save-dev playwright --no-audit --no-fund` | Added browser test and recording dependency |
| `npm run seed` | Seeded local SQLite demo data |
| `npm run dev` | Frontend returned HTTP 200. Both direct and proxied health returned HTTP 200 |
| `npm run typecheck` | Passed |
| `npm run lint` | Passed |
| `npm run test` | Nine tests passed. Final run reported 9.57 seconds wall time and 6.26 seconds in tests |
| `npm run build` | Passed. Vite produced static assets, with two upstream Zod comment warnings |
| `npm run test:browser` | Five scenario checks plus mobile submission and reload passed |
| `npx playwright install ffmpeg` | Downloaded the browser recorder component |
| `node --import tsx scripts/browser-smoke.ts --record` | Passed the six checks and wrote the walkthrough |
| `npm run gemini:check` | BLOCKED · No private key configured locally |

The browser recording is available in [resolution-desk.webm](demo/resolution-desk.webm). Live model selection, natural-language quality, real token usage, monetary cost and provider latency remain unverified. See [test source](../tests/workspace.test.ts) and [browser runner](../scripts/browser-smoke.ts).
