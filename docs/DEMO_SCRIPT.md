# Demonstration

[Watch the recorded Resolution Desk walkthrough](demo/resolution-desk.webm). Playwright recorded the built application in Edge with the local synthetic dataset. The video is silent.

1. Open the workspace and sign in as **Administrator**. Visit **Scenario lab**.
2. Launch **Dashboard mismatch**. Inspect the questions, insert synthetic details, and send them. Open **Evidence** to compare the dashboard, ledger, logs and source. Expand the passing candidate to inspect its diff and assertions. Use **Ownership** to record verification.
3. Launch **Agent productivity**, insert details, and send them. Open **Requirements** for the draft and the TBD metric. Record an approval, then use **Ownership** to create tickets.
4. Launch **After-hours calling** and send the synthetic dialer details. Open **Activity** to see the revision from bug to configuration. Open the policy evidence to see the timezone and the superseded version.
5. Launch **Conflicting stakeholders** and choose **Review conflict**. Both attributed requirements are visible and approval is disabled. To continue, record a rationale, edit the PRD as a new version and approve it.
6. Launch **Failing fix**. Open the candidate evidence to see the incomplete aggregation test and the injected contract test. The request is escalated with the results.
7. Return to **Overview** and inspect the resulting request statuses. Reload the page to verify that request history persists.

To reproduce the recording, run `npm run build`, then `npx playwright install ffmpeg` and `npm run demo:record`. [Playwright video recording](https://playwright.dev/docs/videos)
