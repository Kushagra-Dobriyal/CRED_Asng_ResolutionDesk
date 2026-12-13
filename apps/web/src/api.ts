import type { Classification, Prd, Role, Status } from '../../../packages/shared/src/index.ts';

export type User = { id: number; name: string; email: string; role: Role };
export type Health = { mode: 'demo' | 'live'; geminiConfigured: boolean; model: string | null };
export type RequestItem = { id: number; title: string; requester_id: number; status: Status; classification: Classification;
  confidence: number; reason: string; scenario: number | null; updated_at: string; duplicate_of: number | null };
export type Overview = { byStatus: { status: Status; count: number }[]; recent: RequestItem[];
  followups: { id: number; request_id: number; body: string; due_at: string; title: string }[] };
export type Entry = { id: number; created_at: string };
export type Evidence = Entry & { tool: string; summary: string; payload: string; digest: string };
export type Ticket = Entry & { title: string; description: string; prd_version: number; status: string;
  owner_id: number | null; owner: string | null; blocker: string; due_at: string | null };
export type Doc = { id: number; key: string; title: string; content: string; kind: string; version: number; trust: string;
  effective_at: string; superseded_at: string | null };
export type Detail = {
  request: RequestItem;
  messages: (Entry & { author: string; body: string })[];
  evidence: Evidence[];
  changes: (Entry & { old_class: string; new_class: string; confidence: number; reason: string; evidence_ids: string })[];
  runs: (Entry & { status: string; model: string; duration_ms: number | null; input_tokens: number; output_tokens: number; calls: number; error: string | null })[];
  tools: (Entry & { tool: string; status: string; evidence_id: number | null; error: string | null; duration_ms: number })[];
  audit: (Entry & { actor: string; action: string; metadata: string })[];
  prds: { version: number; content: Prd; created_at: string }[];
  approvals: (Entry & { version: number; actor: string; decision: string; comment: string })[];
  requirements: (Entry & { actor: string; field: string; value: string })[];
  conflicts: { id: number; field: string; first_actor: string; first_value: string; second_actor: string; second_value: string; resolution: string | null }[];
  tickets: Ticket[];
  followups: (Entry & { target: string; target_id: number; body: string; due_at: string; status: string })[];
  feedback: (Entry & { actor: string; rating: number; comment: string })[];
  run?: { id: number; error: { code: string; message: string } | null };
};

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) { super(message); }
}

export async function api<T>(path: string, method = 'GET', payload?: unknown): Promise<T> {
  const response = await fetch('/api' + path, {
    method,
    credentials: 'same-origin',
    ...(payload === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }),
  });
  const json = await response.json().catch(() => null);
  if (!response.ok || !json) {
    throw new ApiError(response.status, json?.error?.code ?? 'NETWORK_ERROR', json?.error?.message ?? 'The workspace API could not be reached.');
  }
  return json.data as T;
}

export const fmt = (value: string) => new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(value));
export const shortDate = (value: string) => new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value));
export const localInput = (value: string) => {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};
export const initials = (name: string) => name.split(' ').slice(0, 2).map(part => part[0]).join('').toUpperCase();
export const errorText = (error: unknown) => error instanceof Error ? error.message : 'The workspace could not complete this action.';
