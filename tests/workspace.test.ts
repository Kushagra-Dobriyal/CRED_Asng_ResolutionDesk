import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { scenarios } from '../packages/shared/src/index.ts';
import type { Plan } from '../packages/shared/src/index.ts';
import { createApp } from '../apps/api/src/app.ts';
import { config, Problem } from '../apps/api/src/config.ts';
import { Store } from '../apps/api/src/store.ts';
import * as provider from '../apps/api/src/ai/provider.ts';

let folder: string;
let path: string;
let db: Store;
let app: ReturnType<typeof createApp>;
type Agent = ReturnType<typeof request.agent>;
const message = (id: number, value: string) => ['/api/requests/' + id + '/messages', { message: value }] as const;
const timestamp = () => new Date(Date.now() - 60_000).toISOString();

beforeEach(() => {
  config.APP_MODE = 'demo';
  folder = mkdtempSync(join(tmpdir(), 'resolution-desk-'));
  path = join(folder, 'test.sqlite');
  db = new Store(path);
  db.seed();
  app = createApp(db);
});

afterEach(() => {
  vi.restoreAllMocks();
  db.close();
  rmSync(folder, { recursive: true, force: true });
});

async function signIn(role = 'admin', instance = app) {
  const session = request.agent(instance);
  await session.post('/api/auth/login').send({ email: role + '@demo.local', password: 'resolution-demo' }).expect(200);
  return session;
}

async function launch(session: Agent, id: number) {
  return (await session.post('/api/demo/scenarios/' + id + '/run').expect(201)).body.data;
}

describe('mandatory evaluation scenarios', () => {
  it('E1 clarifies the dashboard report, reproduces the mismatch and validates a review diff', async () => {
    const session = await signIn();
    const start = await launch(session, 1);
    expect(start.request.status).toBe('Clarifying');
    expect(start.messages.at(-1).body).toContain('Which dashboard, metric and date');
    expect(start.evidence).toHaveLength(0);
    const [route, input] = message(start.request.id, scenarios[0].detail);
    const { data } = (await session.post(route).send(input).expect(200)).body;
    expect(data.request.status).toBe('Verifying');
    const find = (tool: string) => JSON.parse(data.evidence.find((item: { tool: string }) => item.tool === tool).payload);
    expect(find('sandbox.dashboard').reported).toBe(1370);
    expect(find('sandbox.collections').totals.received).toBe(820);
    expect(find('sandbox.logs')[0].event).toBe('dashboard.read');
    expect(find('sandbox.source').code).toContain('row.due');
    const fix = find('sandbox.checkFix');
    expect(fix.pass).toBe(true);
    expect(fix.diff).toContain('+  return rows.reduce((total, row) => total + row.paid');
    expect(fix.results).toHaveLength(3);
    expect(data.messages.at(-1).body).toMatch(/Evidence: E\d/);
    expect((await session.get('/api/sandbox/dashboard').expect(200)).body.data.reported).toBe(1370);
  });

  it('E2 elicits the productivity problem, protects unknowns and requires approval before ticketing', async () => {
    const session = await signIn();
    const start = await launch(session, 2);
    const id = start.request.id;
    expect(start.messages.at(-1).body).toContain('Which agents and workflow step');
    expect(start.prds).toHaveLength(0);
    const [route, input] = message(id, scenarios[1].detail);
    const { data } = (await session.post(route).send(input).expect(200)).body;
    expect(data.request.classification).toBe('feature');
    expect(data.prds[0].content.metrics[0].baseline).toContain('TBD');
    expect(data.prds[0].content.openQuestions.length).toBeGreaterThan(0);
    await session.post('/api/requests/' + id + '/tickets').expect(409);
    await session.post('/api/requests/' + id + '/prds/1/approve').send({ decision: 'Approved' }).expect(200);
    const { data: completed } = (await session.post('/api/requests/' + id + '/tickets').expect(200)).body;
    expect(completed.tickets).toHaveLength(2);
    await session.post('/api/requests/' + id + '/tickets').expect(200);
    await session.patch('/api/tickets/' + completed.tickets[0].id).send({ status: 'Blocked', ownerId: 3, blocker: 'Awaiting a baseline', dueAt: null }).expect(200);
    for (const ticket of completed.tickets) {
      await session.patch('/api/tickets/' + ticket.id).send({ status: 'Done', ownerId: 3, dueAt: null }).expect(200);
    }
    const verified = await session.post('/api/requests/' + id + '/verify').send({ decision: 'Resolved', note: 'Pilot accepted.' }).expect(200);
    expect(verified.body.data.request.status).toBe('Resolved');
    const reopened = await session.post('/api/requests/' + id + '/verify').send({ decision: 'Reopened', note: 'Need a second cohort.' }).expect(200);
    expect(reopened.body.data.request.status).toBe('Reopened');
  });

  it('E3 revises a tentative bug into a config issue using the current synthetic timezone policy', async () => {
    const session = await signIn();
    const start = await launch(session, 3);
    expect(start.request.classification).toBe('bug');
    const [route, input] = message(start.request.id, scenarios[2].detail);
    const { data } = (await session.post(route).send(input).expect(200)).body;
    expect(data.request.classification).toBe('config');
    expect(data.changes[0]).toMatchObject({ old_class: 'bug', new_class: 'config' });
    const policy = JSON.parse(data.evidence[0].payload);
    expect(policy[0].content).toMatch(/19:00.*No exceptions/);
    expect(policy[1].superseded_at).toBeTruthy();
    expect(data.evidence).toHaveLength(1);
    expect(data.messages.at(-1).body).toContain('Asia/Kolkata');
  });

  it('E4 stores both stakeholder positions and blocks approval until a human resolves and revises', async () => {
    const session = await signIn();
    const { request: item, conflicts, requirements, prds } = await launch(session, 4);
    const base = '/api/requests/' + item.id;
    expect(requirements.map((row: { actor: string }) => row.actor)).toEqual(['Sam Chen', 'Priya Shah']);
    expect(conflicts).toHaveLength(1);
    await session.post(base + '/prds/1/approve').send({ decision: 'Approved' }).expect(409);
    await session.post(base + '/tickets').expect(409);
    const engineer = await signIn('engineer');
    await engineer.post('/api/conflicts/' + conflicts[0].id + '/resolve').send({ resolution: 'Mask phone numbers.' }).expect(403);
    await session.post('/api/conflicts/' + conflicts[0].id + '/resolve').send({ resolution: 'Mask phone numbers.' }).expect(200);
    await session.post(base + '/prds/1/approve').send({ decision: 'Approved' }).expect(409);
    const content = { ...prds[0].content, acceptanceCriteria: ['Exports mask phone numbers.'] };
    const { data } = (await session.post(base + '/prds').send({ basedOn: 1, content }).expect(200)).body;
    expect(data.prds.map((row: { version: number }) => row.version)).toEqual([2, 1]);
    expect(data.prds[1].content).toEqual(prds[0].content);
    await session.post(base + '/prds').send({ basedOn: 1, content }).expect(409);
    await session.post(base + '/prds/2/approve').send({ decision: 'Approved' }).expect(200);
    await session.post(base + '/tickets').expect(200);
    const pm = await signIn('pm');
    const added = await pm.post(base + '/requirements').send({ field: 'Customer phone visibility', value: 'Require access to unmasked numbers with approval' }).expect(201);
    expect(added.body.data.conflicts.some((row: { resolution: string | null }) => row.resolution === null)).toBe(true);
    expect(added.body.data.approvals[0].version).toBe(2);
    await session.post(base + '/tickets').expect(409);
  });

  it('E5 runs genuine assertions, revisits one candidate and escalates two failed checks', async () => {
    const session = await signIn();
    const data = await launch(session, 5);
    const testEvidence = data.evidence.filter((item: { tool: string }) => item.tool === 'sandbox.checkFix');
    const checks = testEvidence.map((item: { payload: string }) => JSON.parse(item.payload));
    expect(data.request.status).toBe('Escalated');
    expect(checks.map((item: { candidate: string }) => item.candidate)).toEqual(['settled_only', 'received_totals']);
    expect(checks[0].results[0]).toMatchObject({ id: 'ledger-includes-partial', actual: 500, expected: 820, pass: false });
    expect(checks[1].results.at(-1)).toMatchObject({ id: 'injected-contract-mismatch', actual: 820, expected: 900, pass: false });
    expect(data.messages.at(-1).body).toMatch(/Engineering needs to review/);
    expect(data.audit.some((entry: { action: string }) => entry.action === 'Status · Escalated')).toBe(true);
  });
});

describe('permissions, durability, and agent failure', () => {
  it('rejects forged roles, unsafe tools and foreign request access; audits denied reads', async () => {
    await request(app).get('/api/requests').set('X-Role', 'admin').expect(401);
    await request(app).post('/api/auth/login').set('Origin', 'https://invalid.example').send({}).expect(403);
    const admin = await signIn();
    const requester = await signIn('requester');
    const data = await launch(admin, 1);
    await requester.get('/api/requests/' + data.request.id).expect(404);
    await requester.post('/api/demo/scenarios/1/run').expect(403);
    const own = (await requester.post('/api/requests').send({ title: 'A new issue', message: 'Look at this report.' }).expect(201)).body.data;
    const base = '/api/requests/' + own.request.id;
    await requester.post(base + '/tools').set('X-Role', 'admin').send({ name: 'sandbox.source' }).expect(403);
    await admin.post(base + '/tools').send({ name: 'sandbox.source', path: '.env' }).expect(400);
    await admin.post(base + '/tools').send({ name: 'shell.exec', command: 'echo invalid' }).expect(400);
    await admin.post(base + '/tools').send({ name: 'sandbox.checkFix', candidate: 'received_totals' }).expect(409);
    const detail = (await requester.get(base).expect(200)).body.data;
    expect(detail.tools.some((item: { status: string }) => item.status === 'Denied')).toBe(true);
    expect(detail.evidence).toHaveLength(0);
  });

  it('persists requests, session hashes, due follow-ups, knowledge revisions, feedback and duplicate links', async () => {
    const session = await signIn();
    const cookie = (await request(app).post('/api/auth/login').send({ email: 'admin@demo.local', password: 'resolution-demo' }).expect(200)).headers['set-cookie'][0].split(';')[0];
    const first = await launch(session, 1);
    const second = await launch(session, 1);
    const base = '/api/requests/' + second.request.id;
    await session.post(base + '/duplicate').send({ targetId: first.request.id }).expect(200);
    await session.post(base + '/feedback').send({ rating: 4, comment: 'Use the ledger.' }).expect(201);
    await session.post(base + '/followups').send({ targetId: 4, body: 'Check the ledger notes.', dueAt: timestamp() }).expect(201);
    await session.post('/api/knowledge').send({ key: 'notes-demo', title: 'Reconciliation notes', kind: 'Guide', content: 'Start with the settled ledger.' }).expect(201);
    await session.post('/api/knowledge').send({ key: 'notes-demo', title: 'Reconciliation notes', kind: 'Guide', content: 'Include partial payments.' }).expect(201);
    db.close();
    db = new Store(path);
    app = createApp(db);
    const { data } = (await request(app).get(base).set('Cookie', cookie).expect(200)).body;
    expect(data.request.duplicate_of).toBe(first.request.id);
    expect(data.feedback[0].comment).toBe('Use the ledger.');
    expect(data.followups[0].status).toBe('Due');
    expect((await request(app).get('/api/overview').set('Cookie', cookie).expect(200)).body.data.followups).toHaveLength(1);
    expect((await request(app).get('/api/knowledge?q=reconciliation').set('Cookie', cookie).expect(200)).body.data.map((row: { version: number }) => row.version)).toEqual([2, 1]);
    await request(app).post('/api/followups/' + data.followups[0].id + '/complete').set('Cookie', cookie).expect(200);
  });

  it('saves messages and audits malformed model output, then retries with contextual classification', async () => {
    config.APP_MODE = 'live';
    const session = await signIn();
    const spy = vi.spyOn(provider, 'askGemini').mockResolvedValueOnce({ arbitrary: 'invalid' } as unknown as Plan)
      .mockRejectedValueOnce(new Problem(503, 'AI_RATE_LIMIT', 'Gemini quota or rate limit reached.'))
      .mockResolvedValueOnce({
        message: 'Which team and provider were affected?', intent: 'Inspect delayed messaging', classification: 'config',
        confidence: 0.6, reason: 'Provider status is unknown', missingFacts: ['Provider'], questions: [], decision: 'ASK',
        toolCalls: [], evidenceIds: [], assumptions: [], suggestedNextStep: 'Collect provider details', prd: null,
      });
    const start = (await session.post('/api/requests').send({ title: 'Deferred replies', message: 'Replies arrived two hours late.' }).expect(201)).body.data;
    expect(start.run.error).toBeTruthy();
    expect(start.messages).toHaveLength(1);
    const endpoint = '/api/requests/' + start.request.id + '/reanalyze';
    const quota = (await session.post(endpoint).expect(200)).body.data;
    expect(quota.run.error.code).toBe('AI_RATE_LIMIT');
    const retried = (await session.post(endpoint).expect(200)).body.data;
    expect(retried.run.error).toBeNull();
    expect(retried.request.status).toBe('Clarifying');
    expect(retried.runs.map((run: { status: string }) => run.status)).toEqual(['Completed', 'Failed', 'Failed']);
    expect(JSON.stringify(spy.mock.calls.at(-1)?.[0])).toContain('Replies arrived two hours late.');
  });

  it('redacts synthetic secret-shaped input before persistence and only serves visible requests', async () => {
    const requester = await signIn('requester');
    const admin = await signIn();
    await launch(admin, 1);
    const secret = 'AQ.' + 'x'.repeat(35);
    const { data } = (await requester.post('/api/requests').send({ title: 'A requester case', message: 'Handle ' + secret }).expect(201)).body;
    expect(data.messages[0].body).toContain('[redacted]');
    expect(JSON.stringify(data)).not.toContain(secret);
    const list = (await requester.get('/api/requests').expect(200)).body.data;
    expect(list.rows).toHaveLength(1);
    expect(list.rows[0].id).toBe(data.request.id);
    const query = (await requester.get('/api/requests?q=dashboard').expect(200)).body.data;
    expect(query.rows).toHaveLength(0);
  });
});
