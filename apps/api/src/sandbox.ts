import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { candidates, reportedReceived } from '../../../sandbox/collection-app/src/dashboard.ts';
import type { Candidate, Transaction } from '../../../sandbox/collection-app/src/dashboard.ts';
import type { ToolCall } from '../../../packages/shared/src/index.ts';
import { clean, now, Problem } from './config.ts';
import { hash } from './store.ts';
import type { Store, RequestRow, User } from './store.ts';

const day = '2026-12-12';
const file = new URL('../../../sandbox/collection-app/src/dashboard.ts', import.meta.url);
const oldLine = '  return rows.reduce((total, row) => total + row.due, 0);';
const source = () => readFileSync(file, 'utf8');
const ledger = (db: Store) => db.all<Transaction>('SELECT * FROM sandbox_transactions WHERE day=? ORDER BY id', day);

export function dashboard(db: Store) {
  const data = { day, metric: 'received', reported: reportedReceived(ledger(db)), scope: 'Synthetic Daily Collections' };
  db.run('INSERT INTO sandbox_logs(event,detail,created_at) VALUES (?,?,?)', 'dashboard.read', JSON.stringify(data), now());
  return data;
}

export type KnowledgeRow = { id: number; key: string; title: string; content: string; kind: string; trust: string; version: number; effective_at: string; superseded_at: string | null };
export function knowledge(db: Store, query: string) {
  const terms = [...new Set(query.toLowerCase().match(/[a-z0-9]{3,}/g) ?? [])].slice(0, 9);
  if (!terms.length) return db.all<KnowledgeRow>('SELECT * FROM knowledge ORDER BY superseded_at IS NOT NULL,effective_at DESC,id DESC LIMIT 25');
  const predicates = terms.map(() => "instr(lower(title || ' ' || content), ?) > 0");
  return db.all<KnowledgeRow>(`SELECT * FROM knowledge WHERE ${predicates.join(' OR ')}
    ORDER BY superseded_at IS NOT NULL, (${predicates.join(' + ')}) DESC, effective_at DESC, id DESC LIMIT 8`, ...terms, ...terms);
}

function checkFix(db: Store, candidate: Candidate, failFixture: boolean) {
  const replacement = candidates[candidate];
  const lines = source().split(/\r?\n/);
  const index = lines.indexOf(oldLine);
  if (index < 1 || lines[index + 1] !== '}') throw new Problem(409, 'SOURCE_CHANGED', 'The candidate no longer matches the synthetic source.');
  const path = 'sandbox/collection-app/src/dashboard.ts';
  const diff = [`--- a/${path}`, `+++ b/${path}`, `@@ -${index},3 +${index},3 @@`, ' ' + lines[index - 1],
    '-' + oldLine, '+' + replacement.line, ' ' + lines[index + 1]].join('\n');
  const rows = ledger(db);
  const extra = [...rows, { id: 4, day, due: 240, paid: 100, state: 'partial' }];
  const tests: [string, Transaction[], number][] = [
    ['ledger-includes-partial', rows, 820], ['empty-ledger', [], 0], ['extra-partial-payment', extra, 920],
  ];
  if (failFixture) tests.push(['injected-contract-mismatch', rows, 900]);
  const results = tests.map(([id, input, expected]) => {
    const actual = replacement.calculate(input);
    try {
      assert.equal(actual, expected);
      return { id, pass: true, actual, expected };
    } catch {
      return { id, pass: false, actual, expected };
    }
  });
  return { candidate, diff, results, pass: results.every(test => test.pass), injected: failFixture,
    review: 'Local review draft. Candidate evaluated in memory. Source file unchanged.' };
}

export function executeTool(db: Store, request: RequestRow, actor: User, call: ToolCall, runId: number | null) {
  const start = performance.now();
  let result: { summary: string; payload: unknown };
  let evidenceId: number | null = null;
  let problem: Problem | undefined;
  let status = 'Succeeded';
  try {
    if (call.name !== 'knowledge.search' && actor.role === 'requester') {
      throw new Problem(403, 'TOOL_DENIED', 'A staff member must run sandbox inspection.');
    }
    if (call.name === 'sandbox.checkFix' && !['admin', 'engineer'].includes(actor.role)) {
      throw new Problem(403, 'TOOL_DENIED', 'An engineer or admin must validate a fix.');
    }
    switch (call.name) {
      case 'knowledge.search':
        result = { summary: 'Versioned knowledge sources matching the query', payload: knowledge(db, call.query) };
        break;
      case 'sandbox.logs':
        result = { summary: 'Synthetic collection application logs', payload: db.all('SELECT * FROM sandbox_logs ORDER BY id DESC LIMIT 10') };
        break;
      case 'sandbox.dashboard':
        result = { summary: 'Synthetic dashboard API reproduction', payload: dashboard(db) };
        break;
      case 'sandbox.collections':
        result = { summary: 'Synthetic SQLite ledger and received total', payload: db.get(
          'SELECT COUNT(*) AS transactions,SUM(due) AS due,SUM(paid) AS received FROM sandbox_transactions WHERE day=?', day) };
        result.payload = { totals: result.payload, rows: ledger(db) };
        break;
      case 'sandbox.source':
        result = { summary: 'Allowlisted dashboard aggregation source', payload: { path: 'sandbox/collection-app/src/dashboard.ts', code: source().split('// Pre-reviewed')[0].trim() } };
        break;
      case 'sandbox.policy':
        result = { summary: 'Versioned synthetic dialing policy, with current and superseded versions',
          payload: db.all("SELECT * FROM knowledge WHERE key='dialer-policy' ORDER BY version DESC") };
        break;
      case 'sandbox.checkFix': {
        const required = db.get<{ n: number }>(`SELECT COUNT(DISTINCT tool) AS n FROM evidence WHERE request_id=?
          AND tool IN ('sandbox.dashboard','sandbox.collections','sandbox.source')`, request.id);
        if (required?.n !== 3) throw new Problem(409, 'EVIDENCE_REQUIRED', 'Collect dashboard, ledger and source evidence first.');
        const tested = db.all<{ payload: string }>("SELECT payload FROM evidence WHERE request_id=? AND tool='sandbox.checkFix'", request.id);
        if (tested.some(row => (JSON.parse(row.payload) as { candidate: Candidate }).candidate === call.candidate)) {
          throw new Problem(409, 'ALREADY_TESTED', 'This candidate already has stored results.');
        }
        const payload = checkFix(db, call.candidate, Boolean(request.fail_fixture));
        status = payload.pass ? 'Passed' : 'Tests failed';
        result = { summary: payload.pass ? 'Candidate passed regression checks. Human review is ready.' : 'Candidate failed regression checks. Fix rejected.', payload };
        break;
      }
    }
  } catch (error) {
    problem = error instanceof Problem ? error : new Problem(500, 'TOOL_FAILED', 'Sandbox inspection failed.');
    status = problem.status === 403 ? 'Denied' : 'Failed';
    result = { summary: problem.message, payload: null };
  }
  db.transaction(() => {
    if (!problem) {
      const payload = JSON.stringify(clean(result.payload));
      evidenceId = db.insert('INSERT INTO evidence(request_id,tool,summary,payload,digest,created_at) VALUES (?,?,?,?,?,?)',
        request.id, call.name, result.summary, payload, hash(payload), now());
    }
    db.run(`INSERT INTO tool_runs(request_id,run_id,actor_id,tool,args,status,duration_ms,evidence_id,error,created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?)`, request.id, runId, actor.id, call.name, JSON.stringify(clean(call)), status,
      Math.round(performance.now() - start), evidenceId, problem?.message ?? null, now());
    db.audit('Tool · ' + call.name, request.id, actor.id, { status, evidenceId });
  });
  return { ...result, evidenceId, status, problem };
}

export function fixStatus(db: Store, id: number) {
  const tests = db.all<{ id: number; payload: string }>("SELECT id,payload FROM evidence WHERE request_id=? AND tool='sandbox.checkFix' ORDER BY id", id);
  const passed = tests.findLast(test => (JSON.parse(test.payload) as { pass: boolean }).pass);
  return { tests, passed, exhausted: !passed && tests.length >= 2 };
}
