import { z } from 'zod';

export const classes = ['unknown', 'bug', 'feature', 'enhancement', 'config', 'duplicate'] as const;
export const roles = ['requester', 'pm', 'engineer', 'admin'] as const;
export const statuses = ['New', 'Clarifying', 'Investigating', 'Drafting', 'Awaiting approval', 'In progress', 'Verifying', 'Resolved', 'Escalated', 'Reopened'] as const;
export type Role = typeof roles[number];
export type Classification = typeof classes[number];
export type Status = typeof statuses[number];
const label = z.string().trim().min(1).max(500);
const list = z.array(label).max(8);
export const prdSchema = z.object({
  problem: label, users: list, impact: label, alternatives: list, dependencies: list,
  edgeCases: list, openQuestions: list, acceptanceCriteria: z.array(label).min(1).max(8),
  metrics: z.array(z.object({ metric: label, baseline: label, target: label })).min(1).max(6),
});
export type Prd = z.infer<typeof prdSchema>;
export const toolsSchema = z.discriminatedUnion('name', [
  z.object({ name: z.literal('knowledge.search'), query: label }).strict(),
  z.object({ name: z.literal('sandbox.logs') }).strict(),
  z.object({ name: z.literal('sandbox.dashboard') }).strict(),
  z.object({ name: z.literal('sandbox.collections') }).strict(),
  z.object({ name: z.literal('sandbox.source') }).strict(),
  z.object({ name: z.literal('sandbox.policy') }).strict(),
  z.object({ name: z.literal('sandbox.checkFix'), candidate: z.enum(['received_totals', 'settled_only']) }).strict(),
]);
export type ToolCall = z.infer<typeof toolsSchema>;
export const planSchema = z.object({
  message: z.string().trim().min(1).max(3500), intent: label, classification: z.enum(classes),
  confidence: z.number().min(0).max(1), reason: label, missingFacts: list,
  questions: list, decision: z.enum(['ASK', 'INVESTIGATE', 'GENERATE_PRD', 'APPROVAL', 'ESCALATE', 'RESPOND']),
  toolCalls: z.array(toolsSchema).max(4), evidenceIds: z.array(z.number().int().positive()).max(20),
  assumptions: list, suggestedNextStep: label, prd: prdSchema.nullable(),
}).strict();
export type Plan = z.infer<typeof planSchema>;
export const scenarios = [
  { id: 1, title: 'Dashboard mismatch', area: 'Bug investigation', text: 'The collection dashboard is showing incorrect numbers.',
    detail: 'It is the synthetic Daily Collections dashboard for 2026-12-12. Received shows 1,370, but the settled and partial payment ledger adds to 820.' },
  { id: 2, title: 'Agent productivity', area: 'Product discovery', text: 'We need AI to improve agent productivity.',
    detail: 'Collection agents spend time writing call notes. The goal is to reduce median after-call note time. We have no measured baseline or target yet. Agents must review notes before saving.' },
  { id: 3, title: 'After-hours calling', area: 'Classification review', text: 'The system is not allowing agents to call customers after 7 PM. Please fix this.',
    detail: 'It occurred at 19:15 Asia/Kolkata in the synthetic dialer. Can you verify the policy and exceptions?' },
  { id: 4, title: 'Conflicting stakeholders', area: 'Approval workflow', text: 'We need to export reports for supervisors.',
    detail: 'Supervisors need a CSV export for reconciliation. Track successful exports and have supervisors verify the format.' },
  { id: 5, title: 'Failing fix', area: 'Test and escalation', text: 'The collection dashboard is showing incorrect numbers.',
    detail: 'Synthetic Daily Collections for 2026-12-12 shows 1,370 instead of 820. Please investigate the dashboard and validate a fix.' },
] as const;
