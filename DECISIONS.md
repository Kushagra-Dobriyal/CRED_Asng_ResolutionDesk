# Current implementation decisions

| Topic | Choice and tradeoff | State |
|---|---|---|
| Stack | Node 24, TypeScript, Express, React, Vite, Tailwind and npm workspaces | Implemented |
| Storage | Built-in `node:sqlite` avoids an extra native package on Windows. One API process owns the local DB | Verified |
| Model | Backend-only Google Gen AI SDK. Select a Gemini model from the configured account's list and probe structured output | SDK installed, live account verification pending |
| Modes | Synthetic offline fixtures are the default. Set `APP_MODE=live` to turn on dynamic Gemini planning | Offline verified |
| Roles | Public seeded demo identities with backend session and role checks. Staff share local workspace access. Requesters can see their own cases | Verified locally |
| Collections | Sample data, fixture test injection and fictional 19:00 Asia/Kolkata dialing policy | Verified |
| Candidate handling | Evaluate two scoped functional candidates in memory and retain review diffs and test artifacts | Verified |
| Product | Immutable PRD versions. Human approval gates tickets. Explicit matching-field conflicts retain both positions | Verified |
| Knowledge | SQLite lexical search, dated revisions, prior issue context and human feedback | Verified locally |
| Hosting and source control | Source published to the authorized GitHub repository. The app runs locally on loopback | GitHub source published |
