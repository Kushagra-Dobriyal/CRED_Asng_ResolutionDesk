# Resolution Desk

A local AI-assisted product and engineering workspace for the **Autonomous AI Product & Engineering Agent** assignment. Submit a request, collect missing context, inspect synthetic evidence, review requirements, and track work through verification.

## Run locally

Requires Node.js 24 or newer and npm. From this folder, run:

```powershell
npm ci
npm run seed
npm run dev
```

Open [Resolution Desk](http://127.0.0.1:5173/) and choose **Administrator**. The **Scenario lab** launches all five assignment flows. For scenarios 1–3, choose **Insert synthetic details** in the conversation and then **Send message**. Use **Evidence**, **Requirements**, **Ownership**, and **Activity** to inspect outcomes. Public demo accounts also include Requester, Product manager, and Engineer.

To serve the production web bundle and API together:

```powershell
npm run build
npm start
```

Open the [bundled app](http://127.0.0.1:4173/). Stop the development process first if it already owns port 4173. The app binds to loopback. It auto-seeds the synthetic data, stores workspace state in `data/agent.sqlite`, and uses one Node process per database file.

## Enable live Gemini

1. Rotate any key shared through a screenshot or chat in [Google AI Studio](https://aistudio.google.com/apikey).
2. Copy `.env.example` to a private root `.env` and set `GEMINI_API_KEY` with the new value.
3. Run `npm run gemini:check` with `GEMINI_MODEL` empty to list the models that the account reports for content generation.
4. Put a model from that list in `GEMINI_MODEL` and run `npm run gemini:check` again. A successful check returns the model, a validated decision, latency and token counts.
5. Set `APP_MODE=live` and restart the server. Check the mode label in the sidebar and the model name in **Activity** after an agent run.

The default offline mode exercises five explicit synthetic cases and offers the same manual workspace tools for other requests. Live mode uses the Google Gen AI SDK to plan from the ongoing conversation and observations. [Google Gen AI JavaScript SDK](https://googleapis.github.io/js-genai/)

## Verify

```powershell
npm run typecheck
npm run lint
npm run test
npm run build
npm run test:browser
```

Browser checks use installed Microsoft Edge by default. Set `BROWSER_CHANNEL` to `chrome` to use installed Google Chrome. To reproduce the silent walkthrough, install the Playwright recorder with `npx playwright install ffmpeg` and run `npm run demo:record`. The browser script uses an isolated synthetic SQLite database and writes screenshots to `artifacts/`. [Playwright browser channels](https://playwright.dev/docs/browsers#google-chrome--microsoft-edge), [Playwright video recording](https://playwright.dev/docs/videos)

- [Demo script](docs/DEMO_SCRIPT.md) and [walkthrough video](docs/demo/resolution-desk.webm)
- [Architecture](docs/ARCHITECTURE.md) and [API contract](docs/API_CONTRACT.md)
- [Evaluation results](docs/EVALUATION_RESULTS.md) and [known limitations](docs/KNOWN_LIMITATIONS.md)
- [Original assignment](docs/source/AI_Engineering_Assignment_2026-27.pdf) and [decision log](DECISION_LOG.md)
