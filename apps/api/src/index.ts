import { createApp } from './app.ts';
import { config, databasePath } from './config.ts';
import { Store } from './store.ts';

const db = new Store(databasePath);
db.seed();
// The local runtime owns a single server process per database file.
db.run("UPDATE agent_runs SET status='Failed',error='The server restarted. Retry the request.' WHERE status='Running'");
const app = createApp(db, { serveWeb: true });
const server = app.listen(config.PORT, '127.0.0.1', () => console.log('Resolution Desk listening on http://127.0.0.1:' + config.PORT));
for (const event of ['SIGTERM', 'SIGINT'] as const) {
  process.once(event, () => server.close(() => db.close()));
}
