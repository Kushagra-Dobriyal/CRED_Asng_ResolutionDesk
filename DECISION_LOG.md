# Architecture and tradeoff decision log

## 2026-12-13 · Context design

The assignment brief calls for a verifiable local agent with five adversarial scenarios. The build kit proposed TypeScript, Express, React, SQLite and Gemini. Managed storage, orchestration frameworks and third-party integrations were deferred to keep the first runnable workspace small.

## 2026-12-13 · Runtime and persistence

Use the built-in Node 24 SQLite module with versioned schema initialization, foreign keys and WAL. A file-backed store provides persistence across restarts without a separate database process or native npm extension. The installation uses one Express process per SQLite file. In-memory and temporary file databases support tests. Local Node reported SQLite 3.51.2.

## 2026-12-13 · Agent decisions and credentials

Use server-side Gemini JSON schema output with independent Zod validation. The model describes the next decision and proposes typed tools. Express owns permissions, approval state and run budgets. Classification revisions and evidence are persisted as their decisions occur. Offline fixtures kept the workflow testable while a private replacement Gemini key was pending. The screenshot credential was kept out of the environment and Git.

## 2026-12-13 · Synthetic investigation

Implement one real dashboard calculation defect and a policy example with current and superseded versions. Run two scoped aggregation alternatives with Node assertions against known payment cases. A diff derives from the actual sandbox source line. Passing results produce a local review item. Two failures preserve both attempts and trigger escalation. GitHub and production connectors would require separate safe targets and authorization.

## 2026-12-13 · Human control and retrieval

Store each PRD version and stakeholder position separately. Exact field matching gives a deterministic conflict check and a rationale trail. The reviewer resolves, revises, and approves the latest document before ticket generation. Lexical search, effective dates, supersession and bounded recent history provide auditable knowledge. Semantic contradiction discovery and embedding retrieval remain open.

## 2026-12-13 · Evaluation and presentation

Use Supertest and SQLite for assertions on the actual API, with provider failures substituted at the model boundary. Use Playwright and installed Edge for the built app, mobile viewport verification and a reproducible silent demo. This verifies local workflow behavior and leaves live model quality as an independent evaluation gate. [Playwright video recording](https://playwright.dev/docs/videos)

## 2026-12-13 · GitHub publication

The user authorized publishing `main` to `Kushagra-Dobriyal/CRED_Asng_ResolutionDesk`. Preflight showed zero branch heads on the target. `git push -u origin main` created `main` from verified delivery commit `f72a20b` and configured local tracking. The application continues to run locally.

## 2026-12-13 · Reproducible review

The README leads with a local investigation and shows the evidence panel captured by the browser test. The passing and failing examples use the same ledger, making it possible to inspect why one candidate reaches review and another triggers escalation. Live Gemini setup is optional and has a separate verification step.
