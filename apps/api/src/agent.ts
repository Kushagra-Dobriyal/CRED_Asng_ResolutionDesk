import { performance } from 'node:perf_hooks';
import type { Plan, Prd, Status } from '../../../packages/shared/src/index.ts';
import { planSchema } from '../../../packages/shared/src/index.ts';
import { config, clean, now, Problem } from './config.ts';
import type { Evidence, RequestRow, Store, User } from './store.ts';
import { askGemini, model } from './ai/provider.ts';
import { demoPlan } from './ai/demo.ts';
import { executeTool, fixStatus } from './sandbox.ts';

export function messagesFor(db: Store, id: number) {
  return db.all<{ id: number; body: string; author: string; created_at: string }>(
    'SELECT id,body,author,created_at FROM messages WHERE request_id=? ORDER BY id DESC LIMIT 100', id).reverse();
}
export function addMessage(db: Store, id: number, actor: User | null, body: string) {
  db.run('INSERT INTO messages(request_id,user_id,author,body,created_at) VALUES (?,?,?,?,?)',
    id, actor?.id ?? null, actor?.name ?? 'Agent', body, now());
  db.run('UPDATE requests SET updated_at=? WHERE id=?', now(), id);
}
export function evidenceFor(db: Store, id: number) {
  return db.all<Evidence>('SELECT id,tool,summary,payload,digest,created_at FROM evidence WHERE request_id=? ORDER BY id DESC LIMIT 80', id).reverse();
}

export function assertIdle(db: Store, id: number) {
  if (db.get("SELECT id FROM agent_runs WHERE request_id=? AND status='Running'", id)) {
    throw new Problem(409, 'RUN_ACTIVE', 'An agent run is already active for this request.');
  }
}

export function setStatus(db: Store, id: number, status: Status, actor: User | null, details: unknown = {}) {
  const previous = db.request(id)?.status;
  if (previous === status) return;
  db.run('UPDATE requests SET status=?,updated_at=? WHERE id=?', status, now(), id);
  db.audit('Status · ' + status, id, actor?.id ?? null, { previous, details });
}

export function savePrd(db: Store, request: RequestRow, actor: User, content: Prd) {
  const current = db.get<{ version: number; content: string }>('SELECT version,content FROM prds WHERE request_id=? ORDER BY version DESC LIMIT 1', request.id);
  const body = JSON.stringify(clean(content));
  if (current?.content === body) return current.version;
  const version = (current?.version ?? 0) + 1;
  db.run('INSERT INTO prds VALUES (?,?,?,?,?)', request.id, version, body, actor.id, now());
  db.audit('PRD version created', request.id, actor.id, { version });
  setStatus(db, request.id, 'Awaiting approval', actor);
  return version;
}

function classify(db: Store, req: RequestRow, actor: User, plan: Plan, ids: number[]) {
  if (req.duplicate_of) return;
  if (req.classification !== plan.classification) {
    db.run('INSERT INTO changes(request_id,old_class,new_class,confidence,reason,evidence_ids,created_at) VALUES (?,?,?,?,?,?,?)',
      req.id, req.classification, plan.classification, plan.confidence, plan.reason, JSON.stringify(ids), now());
  }
  db.run('UPDATE requests SET classification=?,reason=?,confidence=?,updated_at=? WHERE id=?',
    plan.classification, plan.reason, plan.confidence, now(), req.id);
  db.audit('Agent decision · ' + plan.decision, req.id, actor.id, {
    intent: plan.intent, classification: plan.classification, reason: plan.reason, missingFacts: plan.missingFacts,
    assumptions: plan.assumptions, suggestedNextStep: plan.suggestedNextStep, evidenceIds: ids,
  });
}

const statusByDecision: Partial<Record<Plan['decision'], Status>> = {
  ASK: 'Clarifying', INVESTIGATE: 'Investigating', GENERATE_PRD: 'Drafting', ESCALATE: 'Escalated',
};

export function checkRunBudget(db: Store, actor: User) {
  const recent = db.get<{ n: number }>('SELECT COUNT(*) AS n FROM agent_runs WHERE actor_id=? AND created_at>?', actor.id,
    new Date(Date.now() - 60_000).toISOString());
  if ((recent?.n ?? 0) >= 10) throw new Problem(429, 'RUN_LIMIT', 'This account can start up to ten agent runs per minute.');
}

export async function runAgent(db: Store, initial: RequestRow, actor: User, generate = false) {
  assertIdle(db, initial.id);
  checkRunBudget(db, actor);
  const id = initial.id;
  const started = performance.now();
  const isDemo = config.APP_MODE === 'demo';
  const runId = db.insert('INSERT INTO agent_runs(request_id,actor_id,model,status,created_at) VALUES (?,?,?,?,?)',
    id, actor.id, isDemo ? 'Offline synthetic fixture' : model() ?? 'Gemini unconfigured', 'Running', now());
  db.audit('Agent run started', id, actor.id, { runId, generate });
  const budget = { input: 0, output: 0, calls: 0 };
  const observations: { tool: string; status: string; evidenceId: number | null; summary: string }[] = [];
  let toolCount = 0;
  let final: Plan | undefined;
  try {
    const messages = messagesFor(db, id);
    const seen = new Set<string>();
    const deadline = Date.now() + 65000;
    for (let step = 0; step < config.MAX_AGENT_STEPS && Date.now() < deadline; step++) {
      const request = db.request(id)!;
      const evidence = evidenceFor(db, id);
      const remaining = config.MAX_AGENT_STEPS - step - 1;
      const plan = planSchema.parse(clean(isDemo ? demoPlan(request, messages, evidence, generate) : await askGemini({
        request: { title: request.title, classification: request.classification, status: request.status, syntheticScenario: request.scenario },
        role: actor.role, draftRequested: generate, remainingSteps: remaining,
        messages: messages.slice(-18).map(message => ({ author: message.author, text: message.body.slice(0, 1800) })),
        evidence: evidence.slice(-12).map(item => ({ id: item.id, source: item.tool, summary: item.summary, data: item.payload.slice(0, 3600) })),
        toolObservations: observations,
        decisions: db.all('SELECT field,resolution FROM conflicts WHERE request_id=? AND resolved_at IS NOT NULL ORDER BY id DESC LIMIT 10', id),
        feedback: db.all('SELECT rating,comment FROM feedback WHERE request_id=? ORDER BY id DESC LIMIT 6', id),
        relatedRequests: db.all(`SELECT id,title,classification,status FROM requests
          WHERE id<>? AND (?<>'requester' OR requester_id=?) AND classification<>'unknown'
          ORDER BY updated_at DESC LIMIT 12`, id, actor.role, actor.id),
      }, budget)));
      const ids = plan.evidenceIds.filter(ref => evidence.some(item => item.id === ref));
      db.transaction(() => classify(db, request, actor, plan, ids));
      final = { ...plan, evidenceIds: ids };
      if (!plan.toolCalls.length || remaining === 0 || toolCount >= 8) break;
      let ran = false;
      for (const call of plan.toolCalls) {
        const signature = JSON.stringify(call);
        if (seen.has(signature) || toolCount >= 8) continue;
        seen.add(signature);
        toolCount++;
        ran = true;
        const result = executeTool(db, request, actor, call, runId);
        observations.push({ tool: call.name, status: result.status, evidenceId: result.evidenceId, summary: result.summary });
      }
      if (!ran) break;
    }
    if (!final) throw new Problem(504, 'AI_TIMEOUT', 'The agent run timed out. Retry from the request.');
    const plan = final;
    db.transaction(() => {
      const request = db.request(id)!;
      const fixes = fixStatus(db, id);
      const citation = plan.evidenceIds.length ? '\n\nEvidence: ' + plan.evidenceIds.map(ref => 'E' + ref).join(', ') : '';
      const questions = plan.questions.length ? '\n\n' + plan.questions.map(question => '• ' + question).join('\n') : '';
      let status = statusByDecision[plan.decision];
      if (plan.classification === 'config' && evidenceFor(db, id).some(item => plan.evidenceIds.includes(item.id) && item.tool === 'sandbox.policy')) {
        status = 'Verifying';
      }
      let message = plan.message + questions + citation;
      if (plan.toolCalls.length && !fixes.exhausted) message += '\n\nFurther tool work is pending. Review the tool trace before retrying.';
      if (fixes.exhausted) {
        status = 'Escalated';
        message = 'Two sandbox candidates failed validation. Engineering needs to review the test contract and both recorded diffs. No candidate was applied.\n\n' +
          plan.message + '\n\nTest evidence: ' + fixes.tests.map(test => 'E' + test.id).join(', ');
      } else if (fixes.passed) {
        status = 'Verifying';
        message += '\n\nLocal review draft: E' + fixes.passed.id + '.';
      }
      addMessage(db, id, null, message);
      if (plan.decision === 'GENERATE_PRD' && plan.prd && !request.duplicate_of && !fixes.exhausted && !fixes.passed) savePrd(db, request, actor, plan.prd);
      else if (status && (!['In progress', 'Resolved', 'Awaiting approval', 'Verifying'].includes(request.status) || status === 'Escalated')) {
        setStatus(db, id, status, actor, { evidenceIds: plan.evidenceIds });
      }
      db.run('UPDATE agent_runs SET status=?,duration_ms=?,input_tokens=?,output_tokens=?,calls=? WHERE id=?',
        'Completed', Math.round(performance.now() - started), budget.input, budget.output, budget.calls, runId);
      db.audit('Agent run completed', id, actor.id, { runId, ...budget, toolCount });
    });
    return { id: runId, error: null };
  } catch (error) {
    const problem = error instanceof Problem ? error : new Problem(500, 'AGENT_FAILED', 'The agent could not complete the turn. Your request is saved.');
    db.transaction(() => {
      db.run('UPDATE agent_runs SET status=?,duration_ms=?,input_tokens=?,output_tokens=?,calls=?,error=? WHERE id=?',
        'Failed', Math.round(performance.now() - started), budget.input, budget.output, budget.calls, problem.message, runId);
      const fixes = fixStatus(db, id);
      if (fixes.exhausted) setStatus(db, id, 'Escalated', actor, { evidenceIds: fixes.tests.map(test => test.id) });
      db.audit('Agent run failed', id, actor.id, { runId, code: problem.code });
    });
    return { id: runId, error: { code: problem.code, message: problem.message } };
  }
}
