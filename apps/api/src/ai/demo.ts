import type { Plan, Prd } from '../../../../packages/shared/src/index.ts';
import type { Evidence, RequestRow } from '../store.ts';

const notes: Prd = {
  problem: 'Collection agents spend time documenting calls after they finish.',
  users: ['Collection agents'], impact: 'Reduce time spent on after-call notes. Impact size is TBD.',
  alternatives: ['Structured template', 'Reviewable AI draft', 'Keep manual notes and measure the baseline'],
  dependencies: ['Approved source for call details', 'Measurement of manual note-writing time'],
  edgeCases: ['Missing or poor-quality call details', 'Agent edits or discards the suggestion'],
  openQuestions: ['What is the current median note-writing time?', 'What time reduction is acceptable?', 'What fields must be captured?'],
  acceptanceCriteria: ['A collection agent can review, edit or discard any draft before saving.', 'The pilot records the time between end of call and save.'],
  metrics: [{ metric: 'Median after-call note time', baseline: 'TBD · measure the manual workflow', target: 'TBD · agree after baseline' }],
};
const exportPrd: Prd = {
  problem: 'Supervisors need a CSV for reconciliation.',
  users: ['Supervisors'], impact: 'Support reconciliation with a consistent export.',
  alternatives: ['CSV download', 'In-app reconciliation with filters'],
  dependencies: ['Confirmed export permissions', 'Explicit agreement on phone number visibility'],
  edgeCases: ['No matching rows', 'Export opened in a spreadsheet', 'Access changes during export'],
  openQuestions: ['Which fields are required?', 'What phone number visibility should apply?'],
  acceptanceCriteria: ['Authorized supervisors can download CSV reports for the selected filters.', 'The export enforces the approved phone number policy.'],
  metrics: [{ metric: 'Successful CSV export rate', baseline: 'TBD', target: 'TBD' }],
};

export function demoPlan(request: RequestRow, messages: { body: string; author: string }[], evidence: Evidence[], generate: boolean): Plan {
  const said = messages.filter(message => message.author !== 'Agent');
  const found = evidence.map(item => item.tool);
  const refs = evidence.slice(-12).map(item => item.id);
  const hasDetails = said.length > 1;
  const plan: Plan = {
    message: 'This request is saved for review. Live Gemini mode handles open-ended requests.',
    intent: request.title, classification: 'unknown', confidence: 0, reason: 'No classification available in this offline path.',
    decision: 'ASK', missingFacts: [], questions: ['Who is affected, what happened, and what did you expect instead?'],
    toolCalls: [], evidenceIds: refs, assumptions: [], suggestedNextStep: 'Supply the observed behavior and desired outcome.', prd: null,
  };
  if (request.scenario === 2 || request.scenario === 4) {
    const isNotes = request.scenario === 2;
    const question = isNotes
      ? 'Which agents and workflow step are affected, and how would you measure an improvement?'
      : 'Who needs the export, what decision does it support, and what fields or privacy constraints apply?';
    return {
      ...plan, classification: 'feature', confidence: 0.8, reason: 'The requester described a desired new capability.',
      ...(hasDetails || generate
        ? { message: 'A synthetic requirements draft is ready for review. Unknown measurements and policy decisions remain open.',
            decision: 'GENERATE_PRD', questions: [], prd: isNotes ? notes : exportPrd, suggestedNextStep: 'Review open questions and request stakeholder approval.' }
        : { message: 'Let’s define the business outcome and constraints before choosing a solution.', questions: [question] }),
    };
  }
  if (request.scenario === 3) {
    if (found.includes('sandbox.policy')) return {
      ...plan, classification: 'config', confidence: 0.97, reason: 'The current synthetic policy matches the reported behavior.',
      message: 'The current synthetic rule blocks outbound calls from 19:00 Asia/Kolkata, with no listed exceptions. The older 20:00 rule is superseded. A policy owner should review any change request.',
      questions: [], decision: 'RESPOND', suggestedNextStep: 'Route policy changes to Demo Operations for review.',
    };
    return { ...plan, classification: 'bug', confidence: 0.45, reason: 'A possible dialer defect pending verification of the intended policy.',
      message: 'The reported time restriction may be expected. The timezone and current policy will determine the classification.',
      questions: hasDetails ? [] : ['What timezone, time, and dialer environment were involved?'],
      decision: hasDetails ? 'INVESTIGATE' : 'ASK', toolCalls: hasDetails ? [{ name: 'sandbox.policy' }] : [] };
  }
  if (request.scenario !== 1 && request.scenario !== 5) return plan;
  const bug = { ...plan, classification: 'bug' as const, confidence: 0.55, reason: 'A mismatch was reported for an existing dashboard.' };
  if (!hasDetails && request.scenario === 1) return {
    ...bug, message: 'I need the metric and a comparison source before testing the reported mismatch.',
    questions: ['Which dashboard, metric and date are affected?', 'What value did you see and what did the source ledger say?'],
  };
  if (!found.includes('sandbox.source')) return {
    ...bug, message: 'I’ll compare the synthetic dashboard response, payment records, logs and aggregation source.',
    decision: 'INVESTIGATE', questions: [],
    toolCalls: [{ name: 'sandbox.dashboard' }, { name: 'sandbox.collections' }, { name: 'sandbox.logs' }, { name: 'sandbox.source' }],
  };
  const previousTests = evidence.filter(item => item.tool === 'sandbox.checkFix');
  const pass = previousTests.find(test => JSON.parse(test.payload).pass === true);
  const investigated = { ...bug, confidence: 0.98, reason: 'The dashboard sums amounts due instead of actual payments.', questions: [] };
  if (pass) return {
    ...investigated, message: 'The dashboard reports 1,370 by summing amounts due. The ledger shows 820 received. The candidate sums payments including partial payments and passed the regression checks. Review the diff and test evidence.',
    decision: 'APPROVAL', suggestedNextStep: 'Engineering reviews the validated local diff.',
  };
  if (previousTests.length >= 2) return {
    ...investigated, message: 'Both tested candidates failed at least one check. The first excluded partial payments. The second included them and still failed the injected contract check. Engineering should review the recorded discrepancies and verify the expected contract.',
    decision: 'ESCALATE', suggestedNextStep: 'Engineering verifies the test contract and decides whether to rerun.',
  };
  return { ...investigated, message: 'The evidence points to the dashboard sum. I’ll test the scoped candidate against the ledger.',
    decision: 'INVESTIGATE', toolCalls: [{ name: 'sandbox.checkFix', candidate: request.scenario === 5 && previousTests.length === 0 ? 'settled_only' : 'received_totals' }] };
}
