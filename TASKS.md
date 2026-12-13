# Task tracker

Last verified 2026-12-13. Resolution Desk is implemented and locally runnable. The workspace passed the five mandatory offline scenarios.

## Environment and persistence

- [x] Inspect Windows, Node 24.14.1, npm 11.11.0, Git 2.47.1 and all six assignment pages.
- [x] Create npm workspaces, scripts, SQLite schema and repeatable synthetic seed.
- [x] Verify Vite, the Express health endpoint and the Vite API proxy.
- [x] Persist sessions, requests, messages, decisions, evidence, runs, requirements, versions, tickets, follow-ups and feedback.
- [x] Validate server-side authentication, role enforcement, origin checks and requester ownership.
- [ ] Configure a private replacement Gemini key and verify a supported model with the real account.

## Agent and investigation

- [x] Isolate the Google Gen AI adapter and install bounded, schema-validated planning, classification revisions, tool gates and run observability.
- [x] Run the synthetic dashboard investigation with ledger/API/log/source evidence, reviewable candidate diff and real regression checks.
- [x] Record failed checks, evaluate a second candidate and escalate when both fail.
- [x] Verify persisted recovery state with invalid-output and quota failures at the provider boundary.
- [ ] Evaluate live Gemini clarification, classification and tool decisions on the five scenarios and unseen requests.

## Product, ownership and knowledge

- [x] Version PRDs, preserve attributed conflicting requirements, and block approval pending resolution and revision.
- [x] Create approved engineering tickets, track blockers and ownership, record due follow-ups and support verification/reopening.
- [x] Search current/superseded knowledge, keep comparable request history, link confirmed duplicates and record feedback.
- [x] Provide responsive sign-in, overview, request details, investigation, product, activity and scenario launcher.

## Verification and delivery

- [x] Typecheck, lint, test and build. Nine API tests passed, including all five mandatory paths.
- [x] Verify five offline paths in desktop Edge and requester persistence at a mobile viewport.
- [x] Record a short walkthrough, document setup and update architecture, security, API, evaluation and limitations.
- [x] Create local Git history. Source implementation is in `88fd26f`.
- [x] Publish the verified project to the authorized GitHub repository on `main`.
- [x] Verify the README from a fresh clone and check the tracked history for private environment files. See [verification notes](HANDOFF.md#readme-verification).
- [ ] Authorize an external deployment if needed.
- [ ] Add production identity, customer integrations and external reminder delivery if expanding beyond the assignment sandbox.

See [Evaluation results](docs/EVALUATION_RESULTS.md), [known limitations](docs/KNOWN_LIMITATIONS.md) and [handoff](HANDOFF.md).
