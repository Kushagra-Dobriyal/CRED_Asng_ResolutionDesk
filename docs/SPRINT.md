# 90-minute implementation timebox (best-effort MVP, not production promise)

- **0–8m**: environment, repo, root scripts, minimum frontend/backend health. Gate: npm install/launch.
- **8–23m**: SQLite schema + seed + core API/auth. Gate: persistent chat and server auth check.
- **23–40m**: Gemini plan/structured responses + memory/reclassification + tool controls. Gate: live Gemini test (or explicit key/quota blocker).
- **40–54m**: synthetic bug sandbox, true inspection, bounded patch/test and failed-fix recovery. Gate: tests/evidence.
- **54–67m**: PRD/version/approval/conflicts/ownership/knowledge. Gate: API tests and persisted state.
- **67–79m**: responsive dashboard, messages, details, scenario controls. Gate: browser smoke.
- **79–90m**: end-to-end five demos, run test/build, honest limitations, commits, setup/demo instructions. Gate: capture proof.

If behind: do not skip safety/testing or falsely mark done. Defer real GitHub PR, messaging and deployment; complete a useful vertical slice. Document every deferred item.
