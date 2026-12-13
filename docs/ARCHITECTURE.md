# Resolution Desk architecture

```mermaid
flowchart LR
  UI["React / Vite / Tailwind"] -->|same-origin JSON| API["Express routes + Zod"]
  API --> Gate["SQLite sessions + RBAC"]
  Gate --> Flow["Workflow and approval rules"]
  Gate --> Agent["Bounded planner"]
  Agent --> Provider["Gemini adapter or explicit offline fixtures"]
  Agent --> Tools["Typed tool registry + permission checks"]
  Tools --> Sample["Synthetic collections API, ledger, logs, source and test harness"]
  Flow --> DB[("SQLite")]
  Gate --> DB
  Agent --> DB
  Tools --> DB
  Sample --> DB
```

## Agent lifecycle

1. Validate the session, check request access and save the user's message.
2. Create an agent run with a unique active-run constraint per request.
3. Build context from recent messages, scoped historical requests, prior feedback, resolved stakeholder decisions and referenced tool evidence. Treat each source as data when building the Gemini prompt.
4. Validate the model plan with Zod. Enforce tool allowlisting, role checks, fixed arguments and an evidence prerequisite for candidate tests. Store tool results, audit events and evidence hashes.
5. Reconsider the plan after observations. The default is four planning steps with a cap of eight tools per run. The run budget and per-call timeout bound retries. Store the model name, calls, token counts and latency.
6. Save the final response, classification and any new draft. Provider errors preserve the message and expose retry. A recorded failed test remains inspectable. Two failed functional candidates trigger escalation.

## Human review

PRD rows are immutable snapshots with a monotonic version. Approval applies to the current version. A competing stakeholder position records a conflict and prevents approval. After authorized resolution, a reviewer makes a new revision before approval. Engineering tickets are derived from approved acceptance criteria and reference their source PRD version. Ticket status, ownership, blockers, due follow-ups, verification and reopen decisions remain in the request's event history.

The sandbox dashboard computes a genuinely incorrect collection total from seeded records. The registry reads the same dashboard handler, ledger, application logs and allowlisted aggregation source. Candidate test functions run Node assertions in memory and produce a local diff from the known source line. The UI shows both failure and success evidence.

## Data and runtime

Node's built-in SQLite keeps setup dependency-free at the database layer. SQLite schema version 1 is installed with a transaction and foreign keys. WAL and an active-run index protect the local single-process workflow. Sessions are randomly generated, expire after eight hours, and are stored as hashes. The same Express build serves static Vite assets for bundled startup. The development frontend proxies `/api` to Express. [Node SQLite documentation](https://nodejs.org/api/sqlite.html)
