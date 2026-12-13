import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

export const root = fileURLToPath(new URL('../../../', import.meta.url));
export const config = z.object({
  APP_MODE: z.enum(['demo', 'live']).default('demo'),
  DATABASE_URL: z.string().default('file:./data/agent.sqlite'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4173),
  MAX_AGENT_STEPS: z.coerce.number().int().min(2).max(6).default(4),
  GEMINI_TIMEOUT_MS: z.coerce.number().int().min(2000).max(25000).default(15000),
  SECURE_COOKIE: z.enum(['true', 'false']).default('false'),
}).parse(process.env);
export const databasePath = resolve(root, config.DATABASE_URL.replace(/^file:/, ''));
export const now = () => new Date().toISOString();

export class Problem extends Error {
  constructor(public status: number, public code: string, message: string) { super(message); }
}

export function redact(value: string) {
  const key = process.env.GEMINI_API_KEY?.trim();
  const text = key && key.length >= 12 ? value.split(key).join('[redacted]') : value;
  return text.replace(/\b(?:AIza[\w-]{30,}|AQ\.[\w-]{30,}|sk-[\w-]{20,})\b/g, '[redacted]');
}

export function clean<T>(value: T): T {
  return JSON.parse(redact(JSON.stringify(value))) as T;
}
