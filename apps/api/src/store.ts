import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { SQLInputValue } from 'node:sqlite';
import type { Classification, Role, Status } from '../../../packages/shared/src/index.ts';
import { now, clean } from './config.ts';

export type User = { id: number; name: string; email: string; role: Role };
export type RequestRow = {
  id: number; title: string; requester_id: number; classification: Classification;
  confidence: number; reason: string; status: Status; scenario: number | null;
  fail_fixture: number; created_at: string; updated_at: string; duplicate_of: number | null;
};
export type Evidence = { id: number; tool: string; summary: string; payload: string; digest: string; created_at: string };
export const hash = (value: string) => createHash('sha256').update(value).digest('hex');
export const demoUsers = [
  { role: 'requester', name: 'Alex Morgan', email: 'requester@demo.local' },
  { role: 'pm', name: 'Priya Shah', email: 'pm@demo.local' },
  { role: 'engineer', name: 'Sam Chen', email: 'engineer@demo.local' },
  { role: 'admin', name: 'Jordan Lee', email: 'admin@demo.local' },
] as const;
export const demoPassword = 'resolution-demo';

function passwordHash(password: string, salt = randomBytes(16).toString('hex')) {
  return salt + ':' + scryptSync(password, salt, 32).toString('hex');
}

export class Store {
  readonly db: DatabaseSync;
  constructor(path: string) {
    if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec('PRAGMA busy_timeout=3000; PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;');
    const version = this.get<{ user_version: number }>('PRAGMA user_version')?.user_version;
    if (version === 0) this.transaction(() => {
      this.db.exec(`
        CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, role TEXT NOT NULL, password_hash TEXT NOT NULL);
        CREATE TABLE sessions (digest TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users, expires_at TEXT NOT NULL);
        CREATE TABLE requests (id INTEGER PRIMARY KEY, title TEXT NOT NULL, requester_id INTEGER NOT NULL REFERENCES users,
          classification TEXT NOT NULL DEFAULT 'unknown', confidence REAL NOT NULL DEFAULT 0, reason TEXT NOT NULL DEFAULT '',
          status TEXT NOT NULL DEFAULT 'New', scenario INTEGER, fail_fixture INTEGER NOT NULL DEFAULT 0,
          duplicate_of INTEGER REFERENCES requests, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
        CREATE TABLE messages (id INTEGER PRIMARY KEY, request_id INTEGER NOT NULL REFERENCES requests, user_id INTEGER REFERENCES users,
          author TEXT NOT NULL, body TEXT NOT NULL, created_at TEXT NOT NULL);
        CREATE INDEX messages_request ON messages(request_id, id);
        CREATE TABLE changes (id INTEGER PRIMARY KEY, request_id INTEGER NOT NULL REFERENCES requests, old_class TEXT NOT NULL,
          new_class TEXT NOT NULL, confidence REAL NOT NULL, reason TEXT NOT NULL, evidence_ids TEXT NOT NULL, created_at TEXT NOT NULL);
        CREATE TABLE agent_runs (id INTEGER PRIMARY KEY, request_id INTEGER NOT NULL REFERENCES requests, actor_id INTEGER NOT NULL REFERENCES users,
          model TEXT NOT NULL, status TEXT NOT NULL, duration_ms INTEGER, input_tokens INTEGER NOT NULL DEFAULT 0,
          output_tokens INTEGER NOT NULL DEFAULT 0, calls INTEGER NOT NULL DEFAULT 0, error TEXT, created_at TEXT NOT NULL);
        CREATE INDEX runs_actor ON agent_runs(actor_id, created_at);
        CREATE UNIQUE INDEX one_active_run ON agent_runs(request_id) WHERE status='Running';
        CREATE TABLE evidence (id INTEGER PRIMARY KEY, request_id INTEGER NOT NULL REFERENCES requests,
          tool TEXT NOT NULL, summary TEXT NOT NULL, payload TEXT NOT NULL, digest TEXT NOT NULL, created_at TEXT NOT NULL);
        CREATE TABLE tool_runs (id INTEGER PRIMARY KEY, request_id INTEGER NOT NULL REFERENCES requests, run_id INTEGER REFERENCES agent_runs,
          actor_id INTEGER NOT NULL REFERENCES users, tool TEXT NOT NULL, args TEXT NOT NULL, status TEXT NOT NULL,
          duration_ms INTEGER NOT NULL, evidence_id INTEGER REFERENCES evidence, error TEXT, created_at TEXT NOT NULL);
        CREATE TABLE audits (id INTEGER PRIMARY KEY, request_id INTEGER REFERENCES requests, actor_id INTEGER REFERENCES users,
          action TEXT NOT NULL, metadata TEXT NOT NULL, created_at TEXT NOT NULL);
        CREATE INDEX audits_request ON audits(request_id, id);
        CREATE TABLE prds (request_id INTEGER NOT NULL REFERENCES requests, version INTEGER NOT NULL, content TEXT NOT NULL,
          author_id INTEGER NOT NULL REFERENCES users, created_at TEXT NOT NULL, PRIMARY KEY(request_id, version));
        CREATE TABLE approvals (id INTEGER PRIMARY KEY, request_id INTEGER NOT NULL, version INTEGER NOT NULL,
          user_id INTEGER NOT NULL REFERENCES users, decision TEXT NOT NULL, comment TEXT NOT NULL, created_at TEXT NOT NULL,
          UNIQUE(request_id, version), FOREIGN KEY(request_id, version) REFERENCES prds(request_id, version));
        CREATE TABLE requirements (id INTEGER PRIMARY KEY, request_id INTEGER NOT NULL REFERENCES requests, field TEXT NOT NULL,
          value TEXT NOT NULL, user_id INTEGER NOT NULL REFERENCES users, created_at TEXT NOT NULL);
        CREATE TABLE conflicts (id INTEGER PRIMARY KEY, request_id INTEGER NOT NULL REFERENCES requests, field TEXT NOT NULL,
          first_id INTEGER NOT NULL REFERENCES requirements, second_id INTEGER NOT NULL REFERENCES requirements,
          resolution TEXT, resolved_by INTEGER REFERENCES users, resolved_at TEXT, UNIQUE(first_id, second_id));
        CREATE TABLE tickets (id INTEGER PRIMARY KEY, request_id INTEGER NOT NULL, prd_version INTEGER NOT NULL,
          title TEXT NOT NULL, description TEXT NOT NULL, owner_id INTEGER REFERENCES users, status TEXT NOT NULL DEFAULT 'Open',
          blocker TEXT NOT NULL DEFAULT '', due_at TEXT, created_at TEXT NOT NULL,
          UNIQUE(request_id, prd_version, title), FOREIGN KEY(request_id, prd_version) REFERENCES prds(request_id, version));
        CREATE TABLE followups (id INTEGER PRIMARY KEY, request_id INTEGER NOT NULL REFERENCES requests, target_id INTEGER NOT NULL REFERENCES users,
          body TEXT NOT NULL, due_at TEXT NOT NULL, finished_at TEXT, created_at TEXT NOT NULL);
        CREATE TABLE knowledge (id INTEGER PRIMARY KEY, key TEXT NOT NULL, title TEXT NOT NULL, content TEXT NOT NULL, kind TEXT NOT NULL,
          trust TEXT NOT NULL, version INTEGER NOT NULL, effective_at TEXT NOT NULL, superseded_at TEXT, UNIQUE(key, version));
        CREATE TABLE feedback (id INTEGER PRIMARY KEY, request_id INTEGER NOT NULL REFERENCES requests, user_id INTEGER NOT NULL REFERENCES users,
          rating INTEGER NOT NULL, comment TEXT NOT NULL, created_at TEXT NOT NULL);
        CREATE TABLE sandbox_transactions (id INTEGER PRIMARY KEY, day TEXT NOT NULL, due INTEGER NOT NULL, paid INTEGER NOT NULL, state TEXT NOT NULL);
        CREATE TABLE sandbox_logs (id INTEGER PRIMARY KEY, event TEXT NOT NULL, detail TEXT NOT NULL, created_at TEXT NOT NULL);
        PRAGMA user_version=1;
      `);
    });
    else if (version !== 1) throw new Error('Unsupported database schema version.');
  }

  get<T>(sql: string, ...args: SQLInputValue[]) { return this.db.prepare(sql).get(...args) as T | undefined; }
  all<T>(sql: string, ...args: SQLInputValue[]) { return this.db.prepare(sql).all(...args) as T[]; }
  run(sql: string, ...args: SQLInputValue[]) { return this.db.prepare(sql).run(...args); }
  insert(sql: string, ...args: SQLInputValue[]) { return Number(this.run(sql, ...args).lastInsertRowid); }
  close() { this.db.close(); }
  request(id: number) { return this.get<RequestRow>('SELECT * FROM requests WHERE id=?', id); }
  transaction<T>(callback: () => T): T {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const value = callback();
      this.db.exec('COMMIT');
      return value;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  audit(action: string, requestId: number | null, actorId: number | null, details: unknown = {}) {
    this.run('INSERT INTO audits(request_id,actor_id,action,metadata,created_at) VALUES (?,?,?,?,?)',
      requestId, actorId, action, JSON.stringify(clean(details)), now());
  }

  login(email: string, password: string) {
    const user = this.get<User & { password_hash: string }>('SELECT id,name,email,role,password_hash FROM users WHERE email=?', email);
    const stored = user?.password_hash ?? ('0'.repeat(32) + ':' + '0'.repeat(64));
    const actual = passwordHash(password, stored.split(':')[0]);
    if (!timingSafeEqual(Buffer.from(stored), Buffer.from(actual)) || !user) return;
    const token = randomBytes(32).toString('base64url');
    this.run('DELETE FROM sessions WHERE expires_at<=?', now());
    this.run('INSERT INTO sessions VALUES (?,?,?)', hash(token), user.id, new Date(Date.now() + 8 * 3600_000).toISOString());
    this.audit('Signed in', null, user.id);
    const { id, name, role } = user;
    return { token, user: { id, name, email, role } };
  }

  session(token: string) {
    return this.get<User>(`SELECT u.id,u.name,u.email,u.role FROM sessions s JOIN users u ON u.id=s.user_id
      WHERE s.digest=? AND s.expires_at>?`, hash(token), now());
  }

  seed() {
    this.transaction(() => {
      const count = this.get<{ n: number }>('SELECT COUNT(*) AS n FROM users')?.n;
      if (!count) for (const user of demoUsers) {
        this.run('INSERT INTO users(name,email,role,password_hash) VALUES (?,?,?,?)', user.name, user.email, user.role, passwordHash(demoPassword));
      }
      const day = '2026-12-12';
      const rows = [[1, 500, 500, 'settled'], [2, 420, 320, 'partial'], [3, 450, 0, 'pending']];
      for (const [id, due, paid, state] of rows) {
        this.run('INSERT OR IGNORE INTO sandbox_transactions VALUES (?,?,?,?,?)', id, day, due, paid, state);
      }
      this.run('INSERT OR IGNORE INTO sandbox_logs VALUES (1,?,?,?)', 'ledger.snapshot', 'Synthetic ledger loaded for 2026-12-12 (settled, partial, pending).', '2026-12-12T10:00:00.000Z');
      const docs = [
        ['dialer-policy', 'Synthetic outbound dialing window', 'Synthetic rule v2. Calls are allowed from 09:00 through 18:59 Asia/Kolkata. At 19:00 the dialer blocks outgoing calls. No exceptions are defined. Rule owner: Demo Operations.', 'Policy', 'Synthetic source'],
        ['collection-def', 'Collection dashboard metric definition', 'Received is the sum of actual payments, including partial payments. Pending bills add zero to received. Synthetic Daily Collections covers 2026-12-12.', 'Metric', 'Synthetic source'],
        ['export-incident', 'Prior incident: blank report downloads', 'Synthetic closed issue: reports downloaded as empty files after selecting an empty date range. Resolved by confirming the valid filters and showing an empty-state message.', 'Prior issue', 'Synthetic source'],
        ['notes-prd', 'Call notes review requirements', 'Synthetic historical PRD: an agent must review suggested call notes before saving. Keep drafting time and correction rate measurable. No baseline was recorded.', 'Historical PRD', 'Synthetic source'],
      ];
      for (const [key, title, content, kind, trust] of docs) {
        const version = key === 'dialer-policy' ? 2 : 1;
        this.run('INSERT OR IGNORE INTO knowledge(key,title,content,kind,trust,version,effective_at) VALUES (?,?,?,?,?,?,?)',
          key, title, content, kind, trust, version, '2026-12-01T00:00:00.000Z');
      }
      this.run('INSERT OR IGNORE INTO knowledge(key,title,content,kind,trust,version,effective_at,superseded_at) VALUES (?,?,?,?,?,?,?,?)',
        'dialer-policy', 'Superseded synthetic outbound window', 'Synthetic v1 used 20:00 Asia/Kolkata. Replaced by version 2.',
        'Policy', 'Synthetic source', 1, '2026-11-01T00:00:00.000Z', '2026-12-01T00:00:00.000Z');
    });
  }
}
