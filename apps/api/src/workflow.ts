import { z } from 'zod';
import { prdSchema } from '../../../packages/shared/src/index.ts';
import { addMessage, assertIdle, evidenceFor, messagesFor, savePrd, setStatus } from './agent.ts';
import { now, Problem } from './config.ts';
import type { RequestRow, Store, User } from './store.ts';

export const ticketStatuses = ['Open', 'In progress', 'Blocked', 'Done'] as const;
export const line = z.string().trim().min(1).max(240);
export const text = z.string().trim().min(1).max(6000);
export const integer = z.coerce.number().int().positive().max(2_147_483_647);
export const dueDate = z.iso.datetime({ offset: true }).transform(value => new Date(value).toISOString());
export const newPrd = z.object({ basedOn: z.number().int().min(0), content: prdSchema }).strict();
export type Requirement = { id: number; field: string; value: string; user_id: number; created_at: string };
export type PrdRow = { version: number; content: string; created_at: string };

export function allowed(req: RequestRow, actor: User) {
  return actor.role !== 'requester' || req.requester_id === actor.id;
}
export function staff(actor: User, ...roles: User['role'][]) {
  if (!roles.includes(actor.role)) throw new Problem(403, 'FORBIDDEN', 'This role cannot perform that action.');
}
export function accessible(db: Store, id: unknown, actor: User) {
  const item = db.request(integer.parse(id));
  if (!item || !allowed(item, actor)) throw new Problem(404, 'REQUEST_NOT_FOUND', 'Request not found.');
  return item;
}
export function currentPrd(db: Store, id: number) {
  return db.get<PrdRow>('SELECT version,content,created_at FROM prds WHERE request_id=? ORDER BY version DESC LIMIT 1', id);
}
export function unresolved(db: Store, id: number) {
  return Boolean(db.get('SELECT id FROM conflicts WHERE request_id=? AND resolved_at IS NULL', id));
}

export function detail(db: Store, id: number, actor: User) {
  const request = accessible(db, id, actor);
  return {
    request,
    messages: messagesFor(db, id), evidence: evidenceFor(db, id),
    changes: db.all('SELECT * FROM changes WHERE request_id=? ORDER BY id DESC LIMIT 100', id),
    runs: db.all('SELECT * FROM agent_runs WHERE request_id=? ORDER BY id DESC LIMIT 30', id),
    tools: db.all('SELECT * FROM tool_runs WHERE request_id=? ORDER BY id DESC LIMIT 100', id),
    audit: db.all(`SELECT a.id,a.action,a.metadata,a.created_at,COALESCE(u.name,'Agent') AS actor
      FROM audits a LEFT JOIN users u ON u.id=a.actor_id WHERE a.request_id=? ORDER BY a.id DESC LIMIT 100`, id),
    prds: db.all<PrdRow>('SELECT version,content,created_at FROM prds WHERE request_id=? ORDER BY version DESC LIMIT 40', id)
      .map(row => ({ ...row, content: prdSchema.parse(JSON.parse(row.content)) })),
    approvals: db.all(`SELECT a.*,u.name AS actor FROM approvals a JOIN users u ON u.id=a.user_id WHERE request_id=? ORDER BY version DESC`, id),
    requirements: db.all(`SELECT r.*,u.name AS actor FROM requirements r JOIN users u ON u.id=r.user_id WHERE request_id=? ORDER BY id DESC`, id),
    conflicts: db.all(`SELECT c.*,a.value AS first_value,b.value AS second_value,ua.name AS first_actor,ub.name AS second_actor
      FROM conflicts c JOIN requirements a ON a.id=c.first_id JOIN requirements b ON b.id=c.second_id
      JOIN users ua ON ua.id=a.user_id JOIN users ub ON ub.id=b.user_id WHERE c.request_id=? ORDER BY c.id DESC`, id),
    tickets: db.all(`SELECT t.*,u.name AS owner FROM tickets t LEFT JOIN users u ON u.id=t.owner_id WHERE request_id=? ORDER BY t.id`, id),
    followups: db.all(`SELECT f.*,u.name AS target,
      CASE WHEN finished_at IS NOT NULL THEN 'Completed' WHEN due_at<=? THEN 'Due' ELSE 'Scheduled' END AS status
      FROM followups f JOIN users u ON u.id=f.target_id WHERE request_id=? ORDER BY due_at`, now(), id),
    feedback: db.all(`SELECT f.*,u.name AS actor FROM feedback f JOIN users u ON u.id=f.user_id WHERE request_id=? ORDER BY f.id DESC`, id),
  };
}

export function createRequest(db: Store, actor: User, title: string, body: string, scenario: number | null = null) {
  return db.transaction(() => {
    const id = db.insert('INSERT INTO requests(title,requester_id,scenario,fail_fixture,created_at,updated_at) VALUES (?,?,?,?,?,?)',
      title, actor.id, scenario, scenario === 5 ? 1 : 0, now(), now());
    addMessage(db, id, actor, body);
    db.audit('Request submitted', id, actor.id, { scenario });
    if (scenario === 4) {
      const pm = db.get<User>("SELECT id,name,email,role FROM users WHERE role='pm'")!;
      const engineer = db.get<User>("SELECT id,name,email,role FROM users WHERE role='engineer'")!;
      addRequirement(db, id, pm, 'Customer phone visibility', 'Include full phone numbers');
      addRequirement(db, id, engineer, 'Customer phone visibility', 'Mask phone numbers');
      db.audit('Synthetic stakeholder fixture loaded', id, actor.id);
    }
    return db.request(id)!;
  });
}

export function addRequirement(db: Store, id: number, actor: User, field: string, value: string) {
  const existing = db.all<Requirement>(`SELECT * FROM requirements WHERE request_id=? AND field=? COLLATE NOCASE ORDER BY id DESC`, id, field);
  const latestOwn = existing.find(claim => claim.user_id === actor.id);
  if (latestOwn?.value.toLowerCase() === value.toLowerCase()) return latestOwn.id;
  const claimId = db.insert('INSERT INTO requirements(request_id,field,value,user_id,created_at) VALUES (?,?,?,?,?)', id, field, value, actor.id, now());
  const seen = new Set<number>([actor.id]);
  for (const claim of existing) {
    if (seen.has(claim.user_id)) continue;
    seen.add(claim.user_id);
    if (claim.value.toLowerCase() === value.toLowerCase()) continue;
    const conflictId = db.insert('INSERT INTO conflicts(request_id,field,first_id,second_id) VALUES (?,?,?,?)', id, field, claim.id, claimId);
    db.audit('Stakeholder conflict opened', id, actor.id, { conflictId, field });
  }
  db.audit('Stakeholder input recorded', id, actor.id, { claimId, field });
  return claimId;
}

export function approve(db: Store, item: RequestRow, actor: User, version: number, decision: 'Approved' | 'Rejected', comment: string) {
  staff(actor, 'pm', 'admin');
  const id = item.id;
  db.transaction(() => {
    assertIdle(db, id);
    const latest = currentPrd(db, id);
    if (latest?.version !== version) throw new Problem(409, 'STALE_VERSION', 'Review the latest PRD version.');
    if (decision === 'Approved' && unresolved(db, id)) throw new Problem(409, 'OPEN_CONFLICT', 'Resolve stakeholder conflicts before approving this version.');
    if (decision === 'Approved') {
      const resolved = db.get<{ at: string | null }>('SELECT MAX(resolved_at) AS at FROM conflicts WHERE request_id=?', id)?.at;
      const lastInput = db.get<{ at: string | null }>('SELECT MAX(created_at) AS at FROM requirements WHERE request_id=?', id)?.at;
      if ((resolved && resolved >= latest.created_at) || (lastInput && lastInput > latest.created_at)) {
        throw new Problem(409, 'REVIEW_REQUIRED', 'Create a revised PRD reflecting the latest stakeholder input before approval.');
      }
    }
    if (db.get('SELECT id FROM approvals WHERE request_id=? AND version=?', id, version)) {
      throw new Problem(409, 'ALREADY_REVIEWED', 'This version already has a recorded decision.');
    }
    db.run('INSERT INTO approvals(request_id,version,user_id,decision,comment,created_at) VALUES (?,?,?,?,?,?)',
      id, version, actor.id, decision, comment, now());
    setStatus(db, id, decision === 'Approved' ? 'In progress' : 'Drafting', actor);
    db.audit('PRD · ' + decision, id, actor.id, { version, comment });
  });
}

export function writeRevision(db: Store, item: RequestRow, actor: User, basedOn: number, content: z.infer<typeof prdSchema>) {
  staff(actor, 'pm', 'admin');
  return db.transaction(() => {
    assertIdle(db, item.id);
    const current = currentPrd(db, item.id);
    if ((current?.version ?? 0) !== basedOn) throw new Problem(409, 'STALE_VERSION', 'Reload the latest version before editing.');
    if (current?.content === JSON.stringify(content)) throw new Problem(409, 'NO_CHANGES', 'Update the document before saving a new version.');
    return savePrd(db, item, actor, content);
  });
}

export function createTickets(db: Store, item: RequestRow, actor: User) {
  staff(actor, 'admin', 'pm', 'engineer');
  return db.transaction(() => {
    assertIdle(db, item.id);
    const version = currentPrd(db, item.id);
    if (!version || unresolved(db, item.id) || !db.get(
      "SELECT id FROM approvals WHERE request_id=? AND version=? AND decision='Approved'", item.id, version.version)) {
      throw new Problem(409, 'APPROVAL_REQUIRED', 'Approve the latest PRD and resolve conflicts before creating tickets.');
    }
    const content = prdSchema.parse(JSON.parse(version.content));
    for (const [index, criterion] of content.acceptanceCriteria.entries()) {
      db.run(`INSERT OR IGNORE INTO tickets(request_id,prd_version,title,description,created_at) VALUES (?,?,?,?,?)`, item.id, version.version,
        'Acceptance criterion ' + (index + 1), criterion + '\n\nProblem: ' + content.problem, now());
    }
    db.audit('Engineering tickets synced', item.id, actor.id, { version: version.version, count: content.acceptanceCriteria.length });
  });
}
