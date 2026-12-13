# Resolution Desk

An AI assistant for product and engineering teams. Resolution Desk takes reports like “the numbers look wrong,” asks for the missing details, and checks proposed fixes against a sample application. For feature requests, it turns the conversation into a versioned requirements document and tracks approved work through verification.

[Demo video](docs/demo/resolution-desk.webm) · [Evaluation results](docs/EVALUATION_RESULTS.md) · [Architecture](docs/ARCHITECTURE.md) · [Design decisions](DECISION_LOG.md)

## Run locally

Use **Node.js 24+** and **npm**. The five scenarios run with synthetic data and require no API key or database setup.

```bash
git clone https://github.com/Kushagra-Dobriyal/CRED_Asng_ResolutionDesk.git
cd CRED_Asng_ResolutionDesk
npm ci
npm run dev
```

Open [Resolution Desk](http://127.0.0.1:5173/) and select **Administrator → Scenario lab**. The API listens on port `4173` and creates the SQLite database at `data/agent.sqlite` on first use.

## Investigate a dashboard mismatch

> “The collection dashboard is showing incorrect numbers.”

Choose **Dashboard mismatch → Insert synthetic details → Send message**. Open **Evidence** and expand **Candidate passed regression checks**.

The dashboard reports **1,370** received, but the ledger records only **820** in payments. The dashboard sums `row.due`, counting unpaid balances as cash received. Switching to `row.paid` includes the partial payment of **320** and passes all three regression checks.

![Evidence panel showing the proposed change from row.due to row.paid, three passing checks, and the tool history](docs/demo/dashboard-evidence.png)

Now try **Failing fix**. The first candidate counts only settled payments and returns **500**. The second includes the partial payment and returns **820**, but a deliberately conflicting test expects **900**. Resolution Desk escalates the request with both results so an engineer can check the expectation.

## Try the other scenarios

| Scenario | What to inspect |
| --- | --- |
| **Agent productivity** | Send the suggested details and open **Requirements**. The draft leaves the baseline and target open. Approve it, then select **Ownership → Create tickets**. |
| **After-hours calling** | Send the suggested details. **Activity** shows why the classification changed from bug to configuration. **Evidence** shows the current and superseded versions of the fictional 7 PM calling rule. |
| **Conflicting stakeholders** | Select **Review conflict**. Two stakeholders disagree on masking phone numbers in exports. A reviewer must record a decision and revise the requirements before approval. |

Use **Ownership** to assign work, track blockers, and schedule follow-ups. At verification, the requester can confirm the outcome or reopen the issue.

## How the agent works

**Demo mode** uses predefined plans for the five scenarios. The app executes the tools, SQLite queries, permission checks, and tests locally. Other free-form requests receive a generic follow-up.

**Live mode** uses Gemini to choose a follow-up question, revise a classification, propose a tool call, or draft requirements. In both modes, the React UI sends requests to a TypeScript and Express API that controls execution.

| Decision | How the server handles it |
| --- | --- |
| What context matters? | The [agent loop](apps/api/src/agent.ts) supplies recent messages, evidence, feedback, stakeholder decisions, and accessible requests. Tool results inform the next planning step. |
| Can a tool run? | Zod validates the [plan](packages/shared/src/index.ts). The [tool registry](apps/api/src/sandbox.ts) checks permissions and requires dashboard, ledger, and source evidence before testing either of two predefined fixes in memory. The diff goes to human review. |
| When does a run stop? | The default budget is four planning steps with a cap of eight tool calls. **Activity** records latency, calls, and token usage. A [provider failure](apps/api/src/ai/provider.ts) leaves the request available for retry. |
| Who approves requirements? | A product manager or administrator approves a specific version of the product requirements document (PRD). [Workflow rules](apps/api/src/workflow.ts) block new tickets until the latest version has approval and all conflicts are resolved. |

## Enable live Gemini (optional)

1. Copy [`.env.example`](.env.example) to `.env` in the repository root. Set `GEMINI_API_KEY` using a private [Google AI Studio key](https://aistudio.google.com/apikey). Leave `GEMINI_MODEL` empty.
2. Run `npm run gemini:check` to list models available to the account.
3. Set `GEMINI_MODEL` to a returned name. Rerun the check and look for `"checked": true` to confirm a valid structured response.
4. Set `APP_MODE=live`, restart the app, and select **New request**.

Git ignores the local `.env` file. The key stays on the server. Live mode sends request context to Gemini, so use synthetic examples with the shared demo accounts.

## Verify the implementation

The offline evaluation covers **9 API tests**, **5 desktop scenarios**, and **1 mobile submission and reload check**. It includes simulated malformed model output and quota errors. Live Gemini response quality remains unverified. [Results](docs/EVALUATION_RESULTS.md) · [Known limitations](docs/KNOWN_LIMITATIONS.md)

```bash
npm run lint
npm test
npm run build
npm run test:browser
```

The build type-checks the project and bundles the UI with Vite. Browser tests use the bundle and an isolated database. They require installed Microsoft Edge by default, or Google Chrome with `BROWSER_CHANNEL=chrome`.

To serve the built UI and API together, stop the dev servers and run `npm start`. Open [the bundled app](http://127.0.0.1:4173/).

[API reference](docs/API_CONTRACT.md) · [Security controls](docs/SECURITY.md) · [Demo guide](docs/DEMO_SCRIPT.md) · [API tests](tests/workspace.test.ts) · [Browser tests](scripts/browser-smoke.ts)
