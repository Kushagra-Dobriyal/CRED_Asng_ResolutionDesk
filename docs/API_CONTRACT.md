# Workspace API

All paths below start with `/api`. Success returns `{data: ...}`. An error returns `{error: {code, message, requestId}}`. Agent actions that save a request but encounter a provider error return the saved detail and `run.error`. Dates returned by the API are UTC ISO 8601. Role and identity come from an HTTP-only session cookie.

Staff includes Product manager, Engineer and Administrator. Reviewer includes Product manager and Administrator. Requesters can access their own requests. Staff can access any request in the local demo workspace. The detail endpoint includes messages, classification changes, audit, evidence, tool and agent runs, PRDs, approvals, requirements, conflicts, tickets, follow-ups and feedback.

| Method | Path | Payload or query | Access |
|---|---|---|---|
| GET | `/health` | Health, scope, mode and model configuration | Public |
| GET | `/auth/demo-users` | Synthetic account list | Public |
| POST | `/auth/login` | `{email, password}` | Public |
| GET | `/auth/me` | Session actor | Signed in |
| POST | `/auth/logout` | Invalidates session | Signed in |
| GET | `/people` | Workspace accounts | Signed in |
| GET | `/overview` | Status totals, recent requests and due follow-ups | Signed in |
| GET | `/requests` | Optional `q`, `status`, `page`. Up to 30 per page | Signed in |
| POST | `/requests` | `{title, message}`. Creates request and runs analysis | Signed in |
| GET | `/requests/:id` | Request detail and persistent records | Request access |
| POST | `/requests/:id/messages` | `{message}`. Saves and runs analysis | Request access |
| POST | `/requests/:id/reanalyze` | Starts another analysis | Request access |
| POST | `/requests/:id/tools` | Validated tool proposal | Per tool |
| POST | `/requests/:id/generate-prd` | Runs the draft planner | Reviewer |
| POST | `/requests/:id/prds` | `{basedOn, content}`. Creates a snapshot | Reviewer |
| POST | `/requests/:id/prds/:version/approve` | `{decision, comment?}`. Approved or Rejected | Reviewer |
| POST | `/requests/:id/requirements` | `{field, value}`. Adds attributed stakeholder input | Request access |
| POST | `/conflicts/:id/resolve` | `{resolution}`. Records rationale | Reviewer |
| POST | `/requests/:id/tickets` | Creates tickets from current approved acceptance criteria | Staff |
| PATCH | `/tickets/:id` | `{status, ownerId, blocker?, dueAt}`. Owner and due date may be null | Staff |
| POST | `/requests/:id/followups` | `{targetId, body, dueAt}` | Reviewer |
| POST | `/followups/:id/complete` | Records reminder completion | Recipient or reviewer with request access |
| POST | `/requests/:id/verify` | `{decision, note}`. Resolved or Reopened | Original requester or reviewer |
| POST | `/requests/:id/duplicate` | `{targetId}`. Links a primary accessible request | Request access |
| POST | `/requests/:id/feedback` | `{rating, comment}`. Rating 1–5 | Request access |
| GET | `/knowledge` | `q` filters versioned knowledge sources | Signed in |
| POST | `/knowledge` | `{key, title, content, kind}` | Reviewer |
| POST | `/demo/scenarios/:scenarioId/run` | Scenario ID 1–5 | Administrator |
| GET | `/sandbox/dashboard` | Synthetic Daily Collections response | Staff |

Tool arguments follow the shared strict discriminated union. `knowledge.search` accepts a query. The four dashboard inspection tools and the dialer policy tool accept only their names. `sandbox.checkFix` accepts one of two candidate IDs and requires Engineer or Administrator plus dashboard, ledger and source evidence on the request. The sandbox fixture for scenario 5 injects a failing assertion at request creation.
