import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import { z } from 'zod';
import { scenarios, statuses, toolsSchema } from '../../../packages/shared/src/index.ts';
import { config, now, root, clean, Problem } from './config.ts';
import { hash, demoUsers } from './store.ts';
import type { Store, User } from './store.ts';
import { assertIdle, addMessage, checkRunBudget, runAgent, setStatus } from './agent.ts';
import { configured, model } from './ai/provider.ts';
import { executeTool, dashboard, fixStatus, knowledge } from './sandbox.ts';
import { accessible, addRequirement, approve, createRequest, createTickets, detail, dueDate, integer,
  line, newPrd, staff, text, ticketStatuses, writeRevision } from './workflow.ts';

const sessionName = 'resolution_session';
const tokenFrom = (req: Request) => req.headers.cookie?.match(/(?:^|;\s*)resolution_session=([A-Za-z0-9_-]{43})(?:;|$)/)?.[1];
const body = <T extends z.ZodType>(req: Request, schema: T): z.output<T> => schema.parse(clean(req.body ?? {}));
const success = (res: Response, data: unknown, code = 200) => res.status(code).json({ data });
const optionalText = z.string().trim().max(2000).default('');
const requiredUser = (res: Response) => res.locals.user as User;

export function createApp(db: Store, { serveWeb = false } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    res.locals.requestId = randomUUID();
    const origin = req.get('origin');
    const local = ['http://127.0.0.1:5173', 'http://localhost:5173'];
    const host = req.get('host');
    const permittedOrigin = origin && (local.includes(origin) || origin === 'http://' + host || origin === 'https://' + host);
    if (!['HEAD', 'GET', 'OPTIONS'].includes(req.method) && (req.get('sec-fetch-site') === 'cross-site' || (origin && !permittedOrigin))) {
      return next(new Problem(403, 'ORIGIN_DENIED', 'This origin cannot change workspace data.'));
    }
    next();
  });
  app.use('/api', express.json({ limit: '48kb' }));
  const api = express.Router();
  app.use('/api', api);
  const loginAttempts = new Map<string, { count: number; reset: number }>();
  const cookie = { httpOnly: true, sameSite: 'strict' as const, secure: config.SECURE_COOKIE === 'true', path: '/' };
  api.get('/health', (_req, res) => {
    db.get('SELECT 1');
    success(res, { status: 'ok', mode: config.APP_MODE, model: config.APP_MODE === 'live' ? model() ?? null : null, geminiConfigured: configured(), scope: 'Synthetic local workspace' });
  });
  api.get('/auth/demo-users', (_req, res) => success(res, demoUsers));
  api.post('/auth/login', (req, res) => {
    const login = body(req, z.object({ email: z.email().max(180), password: z.string().max(128) }).strict());
    const ip = req.ip ?? 'local';
    const time = Date.now();
    const attempt = loginAttempts.get(ip) ?? { count: 0, reset: time + 60_000 };
    if (attempt.reset <= time) {
      attempt.count = 0;
      attempt.reset = time + 60_000;
    }
    if (++attempt.count > 18) throw new Problem(429, 'LOGIN_LIMIT', 'Too many login attempts. Try again in a minute.');
    loginAttempts.set(ip, attempt);
    const session = db.login(login.email.toLowerCase(), login.password);
    if (!session) throw new Problem(401, 'LOGIN_FAILED', 'Email or password is incorrect.');
    const previous = tokenFrom(req);
    if (previous) db.run('DELETE FROM sessions WHERE digest=?', hash(previous));
    res.cookie(sessionName, session.token, { ...cookie, maxAge: 8 * 3600_000 });
    success(res, session.user);
  });
  api.use((req, res, next) => {
    const token = tokenFrom(req);
    const actor = token && db.session(token);
    if (!actor) return next(new Problem(401, 'AUTH_REQUIRED', 'Sign in to open the workspace.'));
    res.locals.user = actor;
    next();
  });
  api.get('/auth/me', (_req, res) => success(res, requiredUser(res)));
  api.post('/auth/logout', (req, res) => {
    const token = tokenFrom(req);
    if (token) db.run('DELETE FROM sessions WHERE digest=?', hash(token));
    res.clearCookie(sessionName, cookie);
    success(res, { signedOut: true });
  });
  api.get('/people', (_req, res) => success(res, db.all('SELECT id,name,email,role FROM users ORDER BY id')));
  api.get('/requests', (req, res) => {
    const actor = requiredUser(res);
    const query = z.object({ q: z.string().max(120).default(''), page: integer.default(1),
      status: z.enum(statuses).optional() }).parse(req.query);
    const where = `WHERE (?<>'requester' OR requester_id=?) AND (?='' OR instr(lower(title),?)>0) AND (? IS NULL OR status=?)`;
    const args = [actor.role, actor.id, query.q, query.q.toLowerCase(), query.status ?? null, query.status ?? null] as const;
    const totals = db.get<{ count: number }>('SELECT COUNT(*) AS count FROM requests ' + where, ...args);
    const rows = db.all('SELECT * FROM requests ' + where + ' ORDER BY updated_at DESC,id DESC LIMIT 30 OFFSET ?', ...args, (query.page - 1) * 30);
    success(res, { rows, count: totals?.count ?? 0, page: query.page });
  });
  api.get('/overview', (_req, res) => {
    const actor = requiredUser(res);
    const scope = "WHERE (?<>'requester' OR requester_id=?)";
    const byStatus = db.all('SELECT status,COUNT(*) AS count FROM requests ' + scope + ' GROUP BY status', actor.role, actor.id);
    const recent = db.all('SELECT * FROM requests ' + scope + ' ORDER BY updated_at DESC,id DESC LIMIT 6', actor.role, actor.id);
    const followups = db.all(`SELECT f.id,f.request_id,f.body,f.due_at,r.title FROM followups f JOIN requests r ON r.id=f.request_id
      WHERE f.target_id=? AND f.finished_at IS NULL AND f.due_at<=? ORDER BY f.due_at LIMIT 12`, actor.id, now());
    success(res, { byStatus, recent, followups });
  });
  api.post('/requests', async (req, res) => {
    const actor = requiredUser(res);
    const input = body(req, z.object({ title: line, message: text }).strict());
    checkRunBudget(db, actor);
    const item = createRequest(db, actor, input.title, input.message);
    const run = await runAgent(db, item, actor);
    success(res, { ...detail(db, item.id, actor), run }, 201);
  });
  api.post('/demo/scenarios/:scenarioId/run', async (req, res) => {
    const actor = requiredUser(res);
    staff(actor, 'admin');
    const scenario = scenarios.find(item => item.id === integer.parse(req.params.scenarioId));
    if (!scenario) throw new Problem(404, 'SCENARIO_NOT_FOUND', 'Synthetic scenario not found.');
    checkRunBudget(db, actor);
    const item = createRequest(db, actor, scenario.title, scenario.text, scenario.id);
    if (scenario.id === 4 || scenario.id === 5) addMessage(db, item.id, actor, scenario.detail);
    const run = await runAgent(db, item, actor);
    success(res, { ...detail(db, item.id, actor), run }, 201);
  });
  api.get('/knowledge', (req, res) => success(res, knowledge(db, z.string().max(240).parse(req.query.q ?? ''))));
  api.post('/knowledge', (req, res) => {
    const actor = requiredUser(res);
    staff(actor, 'pm', 'admin');
    const input = body(req, z.object({ key: z.string().max(80).regex(/^[a-z0-9-]+$/), title: line, content: text, kind: line }).strict());
    if (['dialer-policy', 'collection-def'].includes(input.key)) throw new Problem(409, 'FIXTURE_LOCKED', 'Synthetic test sources are immutable.');
    const id = db.transaction(() => {
      const previous = db.get<{ id: number; version: number }>('SELECT id,version FROM knowledge WHERE key=? ORDER BY version DESC LIMIT 1', input.key);
      if (previous) db.run('UPDATE knowledge SET superseded_at=? WHERE id=?', now(), previous.id);
      const id = db.insert('INSERT INTO knowledge(key,title,content,kind,trust,version,effective_at) VALUES (?,?,?,?,?,?,?)',
        input.key, input.title, input.content, input.kind, 'Staff submitted', (previous?.version ?? 0) + 1, now());
      db.audit('Knowledge version created', null, actor.id, { id });
      return id;
    });
    success(res, { id }, 201);
  });
  api.get('/sandbox/dashboard', (_req, res) => {
    staff(requiredUser(res), 'pm', 'engineer', 'admin');
    success(res, dashboard(db));
  });
  api.get('/requests/:id', (req, res) => success(res, detail(db, integer.parse(req.params.id), requiredUser(res))));
  api.post('/requests/:id/:action', async (req, res, next) => {
    const actor = requiredUser(res);
    const item = accessible(db, req.params.id, actor);
    const id = item.id;
    assertIdle(db, id);
    switch (req.params.action) {
      case 'messages': {
        const { message } = body(req, z.object({ message: text }).strict());
        checkRunBudget(db, actor);
        db.transaction(() => {
          addMessage(db, id, actor, message);
          db.audit('Message added', id, actor.id);
        });
        break;
      }
      case 'reanalyze': break;
      case 'generate-prd': staff(actor, 'pm', 'admin'); break;
      case 'tools': {
        const call = body(req, toolsSchema);
        const result = executeTool(db, item, actor, call, null);
        if (result.problem) throw result.problem;
        if (call.name === 'sandbox.checkFix') {
          const state = fixStatus(db, id);
          if (state.passed) setStatus(db, id, 'Verifying', actor, { evidenceId: state.passed.id });
          if (state.exhausted) setStatus(db, id, 'Escalated', actor, { evidenceIds: state.tests.map(test => test.id) });
        }
        return success(res, detail(db, id, actor));
      }
      case 'prds': {
        const { basedOn, content } = body(req, newPrd);
        writeRevision(db, item, actor, basedOn, content);
        return success(res, detail(db, id, actor));
      }
      case 'requirements': {
        const input = body(req, z.object({ field: line, value: line }).strict());
        db.transaction(() => addRequirement(db, id, actor, input.field, input.value));
        return success(res, detail(db, id, actor), 201);
      }
      case 'tickets':
        createTickets(db, item, actor);
        return success(res, detail(db, id, actor));
      case 'followups': {
        staff(actor, 'pm', 'admin');
        const input = body(req, z.object({ targetId: integer, body: text, dueAt: dueDate }).strict());
        const target = db.get<User>('SELECT id,name,email,role FROM users WHERE id=?', input.targetId);
        if (!target || (target.role === 'requester' && item.requester_id !== target.id)) {
          throw new Problem(404, 'USER_NOT_FOUND', 'Choose a team member with access to this request.');
        }
        db.transaction(() => {
          const followup = db.insert('INSERT INTO followups(request_id,target_id,body,due_at,created_at) VALUES (?,?,?,?,?)', id, input.targetId, input.body, input.dueAt, now());
          db.audit('Follow-up scheduled', id, actor.id, { followup, dueAt: input.dueAt, targetId: input.targetId });
        });
        return success(res, detail(db, id, actor), 201);
      }
      case 'feedback': {
        const input = body(req, z.object({ rating: z.number().int().min(1).max(5), comment: text }).strict());
        db.transaction(() => {
          db.run('INSERT INTO feedback(request_id,user_id,rating,comment,created_at) VALUES (?,?,?,?,?)', id, actor.id, input.rating, input.comment, now());
          db.audit('Feedback added', id, actor.id, { rating: input.rating });
        });
        return success(res, detail(db, id, actor), 201);
      }
      case 'duplicate': {
        const { targetId } = body(req, z.object({ targetId: integer }).strict());
        const target = accessible(db, targetId, actor);
        if (targetId === id || target.duplicate_of) throw new Problem(409, 'INVALID_DUPLICATE', 'Choose a different, primary request.');
        db.transaction(() => {
          db.run("UPDATE requests SET classification='duplicate',confidence=1,reason=?,duplicate_of=?,updated_at=? WHERE id=?",
            'Confirmed by ' + actor.name, targetId, now(), id);
          db.run(`INSERT INTO changes(request_id,old_class,new_class,confidence,reason,evidence_ids,created_at) VALUES (?,?,?,?,?,?,?)`,
            id, item.classification, 'duplicate', 1, 'Confirmed link to request #' + targetId, '[]', now());
          db.audit('Duplicate linked', id, actor.id, { targetId });
        });
        return success(res, detail(db, id, actor));
      }
      case 'verify': {
        const input = body(req, z.object({ decision: z.enum(['Resolved', 'Reopened']), note: text }).strict());
        if (actor.id !== item.requester_id && actor.role !== 'admin' && actor.role !== 'pm') staff(actor, 'admin');
        const allowed = input.decision === 'Resolved' ? ['Verifying'] : ['Verifying', 'Resolved', 'Escalated'];
        if (!allowed.includes(item.status)) throw new Problem(409, 'INVALID_TRANSITION', 'This request is not awaiting verification or eligible to reopen.');
        db.transaction(() => {
          setStatus(db, id, input.decision, actor, { note: input.note });
          addMessage(db, id, actor, input.note);
        });
        return success(res, detail(db, id, actor));
      }
      default: return next();
    }
    const run = await runAgent(db, item, actor, req.params.action === 'generate-prd');
    return success(res, { ...detail(db, id, actor), run });
  });
  api.post('/requests/:id/prds/:version/approve', (req, res) => {
    const actor = requiredUser(res);
    const item = accessible(db, req.params.id, actor);
    const input = body(req, z.object({ decision: z.enum(['Approved', 'Rejected']), comment: optionalText }).strict());
    approve(db, item, actor, integer.parse(req.params.version), input.decision, input.comment);
    success(res, detail(db, item.id, actor));
  });
  api.post('/conflicts/:id/resolve', (req, res) => {
    const actor = requiredUser(res);
    staff(actor, 'pm', 'admin');
    const input = body(req, z.object({ resolution: text }).strict());
    const id = integer.parse(req.params.id);
    const conflict = db.get<{ request_id: number; resolved_at: string | null }>('SELECT request_id,resolved_at FROM conflicts WHERE id=?', id);
    if (!conflict) throw new Problem(404, 'CONFLICT_NOT_FOUND', 'Conflict not found.');
    assertIdle(db, conflict.request_id);
    if (conflict.resolved_at) throw new Problem(409, 'ALREADY_RESOLVED', 'This conflict already has a recorded decision.');
    db.transaction(() => {
      db.run('UPDATE conflicts SET resolution=?,resolved_by=?,resolved_at=? WHERE id=?', input.resolution, actor.id, now(), id);
      db.audit('Stakeholder conflict resolved', conflict.request_id, actor.id, { conflictId: id, resolution: input.resolution });
    });
    success(res, detail(db, conflict.request_id, actor));
  });
  api.patch('/tickets/:id', (req, res) => {
    const actor = requiredUser(res);
    staff(actor, 'pm', 'engineer', 'admin');
    const input = body(req, z.object({ status: z.enum(ticketStatuses), ownerId: integer.nullable(), blocker: optionalText, dueAt: dueDate.nullable() }).strict());
    const id = integer.parse(req.params.id);
    const ticket = db.get<{ request_id: number }>('SELECT request_id FROM tickets WHERE id=?', id);
    if (!ticket) throw new Problem(404, 'TICKET_NOT_FOUND', 'Ticket not found.');
    assertIdle(db, ticket.request_id);
    if (input.ownerId && !db.get("SELECT id FROM users WHERE id=? AND role<>'requester'", input.ownerId)) {
      throw new Problem(400, 'INVALID_OWNER', 'Select a staff member as ticket owner.');
    }
    if (input.status === 'Blocked' && !input.blocker) throw new Problem(400, 'BLOCKER_REQUIRED', 'Describe the blocker before saving.');
    db.transaction(() => {
      db.run('UPDATE tickets SET status=?,owner_id=?,blocker=?,due_at=? WHERE id=?', input.status, input.ownerId, input.blocker, input.dueAt, id);
      db.audit('Ticket updated', ticket.request_id, actor.id, { ticketId: id, ...input });
      const remaining = db.get(`SELECT t.id FROM tickets t WHERE t.request_id=? AND t.prd_version=
        (SELECT MAX(version) FROM prds WHERE request_id=?) AND t.status<>'Done'`, ticket.request_id, ticket.request_id);
      const latest = db.get<{ prd_version: number }>('SELECT prd_version FROM tickets WHERE id=?', id)?.prd_version;
      const version = db.get<{ version: number }>("SELECT MAX(version) AS version FROM approvals WHERE request_id=? AND decision='Approved'", ticket.request_id);
      if (latest === version?.version && !['Resolved', 'Awaiting approval', 'Drafting', 'Escalated'].includes(db.request(ticket.request_id)!.status)) {
        setStatus(db, ticket.request_id, remaining ? 'In progress' : 'Verifying', actor);
      }
    });
    success(res, detail(db, ticket.request_id, actor));
  });
  api.post('/followups/:id/complete', (req, res) => {
    const actor = requiredUser(res);
    const id = integer.parse(req.params.id);
    const followup = db.get<{ request_id: number; target_id: number; finished_at: string | null }>('SELECT request_id,target_id,finished_at FROM followups WHERE id=?', id);
    if (!followup || (followup.target_id !== actor.id && !['pm', 'admin'].includes(actor.role))) {
      throw new Problem(404, 'FOLLOWUP_NOT_FOUND', 'Follow-up not found.');
    }
    accessible(db, followup.request_id, actor);
    if (!followup.finished_at) db.transaction(() => {
      db.run('UPDATE followups SET finished_at=? WHERE id=?', now(), id);
      db.audit('Follow-up completed', followup.request_id, actor.id, { followupId: id });
    });
    success(res, detail(db, followup.request_id, actor));
  });
  api.use((_req, _res, next) => next(new Problem(404, 'ROUTE_NOT_FOUND', 'API route not found.')));
  if (serveWeb) {
    const web = resolve(root, 'apps/web/dist');
    if (existsSync(resolve(web, 'index.html'))) {
      app.use(express.static(web));
      app.get('/{*path}', (_req, res) => res.sendFile(resolve(web, 'index.html')));
    }
  }
  app.use((error: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) return next(error);
    let problem = error instanceof Problem ? error : new Problem(500, 'INTERNAL_ERROR', 'The workspace could not complete the request.');
    if (error instanceof z.ZodError) {
      problem = new Problem(400, 'INVALID_INPUT', error.issues.map(issue => issue.path.join('.') + ' ' + issue.message).join(' · '));
    } else if ((error as { type?: string } | null)?.type === 'entity.parse.failed') {
      problem = new Problem(400, 'INVALID_JSON', 'Send a valid JSON request body.');
    } else if ((error as { type?: string } | null)?.type === 'entity.too.large') {
      problem = new Problem(413, 'PAYLOAD_TOO_LARGE', 'The request body exceeds the size limit.');
    }
    res.status(problem.status).json({ error: { code: problem.code, message: problem.message, requestId: res.locals.requestId } });
  });
  return app;
}
