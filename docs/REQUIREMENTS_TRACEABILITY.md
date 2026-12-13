# Assignment traceability and acceptance criteria

The quoted scenario texts below are the assignment's, not invented organization facts.

| PDF section | Functional proof expected | Primary phase |
|---|---|---|
| 2A (p1) | At least one ambiguous request triggers an adaptive question and persists answer; repeat is not asked again | 03 |
| 2B (p2) | Classify all 5 types; explain evidence; evidence can revise type | 03 |
| 2C (p2) | Genuine sandbox read operations (log/API/DB/code), root-cause trace, safe patch/test + review, escalation | 04 |
| 2D (p2–3) | PRD with impact/personas/alternatives/edge cases/criteria/metrics; approvals and tickets; versioning | 05 |
| 2E (p3) | Tickets/status/blockers/follow-ups/approvals/user verification/reopen/audit survive restart | 05,06 |
| 2F (p3) | Previous issues/docs/PRDs/rules/feedback/dedupe/stale and conflict signals influence decisions | 03,05 |
| 3 (p3–4) | Persistent context, dynamic policy-gated decisions, tools, HITL, RBAC, observability, recovery, eval and cost controls | 02–07 |
| 4 scenario 1 (p4) | Wrong dashboard numbers investigated with evidence + next action | 04,07 |
| 4 scenario 2 (p4) | Vague productivity request questioned; actionable PRD without invented details | 05,07 |
| 4 scenario 3 (p4) | After-7-PM call issue classified based on synthetic policy source; initial bug label may be corrected | 03,07 |
| 4 scenario 4 (p4) | Conflicting stakeholder requirement fields flagged and approval blocked; old versions remain visible | 05,07 |
| 4 scenario 5 (p4–5) | Failed fix test results recorded, revisited, escalated; no false success | 04,07 |
| 5 Deliverables (p5) | App, source+commits, docs, sandbox, eval, setup, video, limits | 07 |
| 6 Evaluation (p5) | Unseen prompts, contradictions, injected errors and live workflow changes tested | 07 |
| 7 Timeline (p5) | 7 calendar days in assignment; working scope first | all |

**Acceptance gate:** statuses must be marked PASS/FAIL/UNIMPLEMENTED with real evidence (`docs/EVALUATION_RESULTS.md` generated during implementation); no 'pass' because code was written without running it.
