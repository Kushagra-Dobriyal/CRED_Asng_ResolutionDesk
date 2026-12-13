import { AlertCircle, ArrowDownUp, ArrowRight, Box, Bug, ChevronRight, CircleHelp, FlaskConical, GitPullRequest,
  Layers3, LoaderCircle, Plus, Sparkles } from 'lucide-react';
import type { ReactNode } from 'react';
import { scenarios } from '../../../packages/shared/src/index.ts';
import type { RequestItem } from './api.ts';
import { shortDate } from './api.ts';

const icons = [Bug, Sparkles, ArrowDownUp, Layers3, GitPullRequest];
const shades = ['indigo', 'violet', 'amber', 'teal', 'rose'];

export function Logo() {
  return <div className="brand"><span className="brand-mark"><Layers3 size={20} strokeWidth={2.3} /></span><span>Resolution<span className="brand-light"> Desk</span></span></div>;
}
export function Pill({ value }: { value: string }) {
  const group = ['Resolved', 'Completed', 'Approved', 'Passed', 'Done', 'Succeeded', 'Current'].includes(value)
    ? 'green' : ['Escalated', 'Blocked', 'Failed', 'Tests failed', 'Denied', 'Rejected', 'Conflict'].includes(value)
      ? 'red' : ['Awaiting approval', 'Due', 'Clarifying', 'Superseded'].includes(value)
        ? 'amber' : ['Investigating', 'Drafting', 'In progress', 'Verifying', 'Running', 'Reopened'].includes(value) ? 'indigo' : 'neutral';
  return <span className={'pill ' + group}><span />{value}</span>;
}
export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return <div className="empty"><span className="empty-icon"><Box size={21} /></span><strong>{title}</strong>{children && <p>{children}</p>}{action}</div>;
}
export function ErrorBox({ message }: { message?: string | null }) {
  return message ? <div className="error" role="alert"><AlertCircle size={18} />{message}</div> : null;
}
export function Loading({ label = 'Loading workspace…' }: { label?: string }) {
  return <div className="loading" role="status"><LoaderCircle className="spin" size={19} />{label}</div>;
}
export function PageTitle({ eyebrow, title, children, action }: { eyebrow?: string; title: string; children?: ReactNode; action?: ReactNode }) {
  return <section className="page-title"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1>{children && <p>{children}</p>}</div>{action}</section>;
}
export function RequestTable({ rows, open, create }: { rows: RequestItem[]; open: (id: number) => void; create?: () => void }) {
  if (!rows.length) return <Empty title="No requests to show">Submit a request or launch a synthetic scenario to get started.
    {create && <button className="button small" onClick={create}><Plus size={15} /> New request</button>}</Empty>;
  return <div className="table-scroll"><table><thead><tr><th>Request</th><th>Type</th><th>Status</th><th>Updated</th><th aria-label="Open request" /></tr></thead>
    <tbody>{rows.map(row => <tr key={row.id}><td><button className="table-title" onClick={() => open(row.id)}><span className="row-icon"><CircleHelp size={17} /></span>
      <span><strong>{row.title}</strong><small>REQ-{String(row.id).padStart(3, '0')}{row.scenario ? ' · Synthetic scenario' : ''}</small></span></button></td>
      <td className="capitalize">{row.classification === 'unknown' ? 'Unclassified' : row.classification}</td><td><Pill value={row.status} /></td><td>{shortDate(row.updated_at)}</td>
      <td><button className="icon-button" aria-label={'Open ' + row.title} onClick={() => open(row.id)}><ChevronRight size={17} /></button></td></tr>)}</tbody></table></div>;
}
export function ScenarioList({ launch, busy, enabled }: { launch: (id: number) => void; busy: boolean; enabled: boolean }) {
  return <div className="scenario-list">{scenarios.map((scenario, index) => {
    const Icon = icons[index];
    return <button key={scenario.id} className="scenario-row" disabled={busy || !enabled} onClick={() => launch(scenario.id)}>
      <span className={'scenario-icon ' + shades[index]}><Icon size={18} /></span><span className="scenario-name"><strong>{scenario.title}</strong><small>{scenario.area}</small></span><ArrowRight className="row-arrow" size={16} />
    </button>;
  })}{!enabled && <small className="muted list-note">Switch to the demo Administrator to launch scenarios.</small>}</div>;
}
export function ScenarioTitle() {
  return <><span className="heading-icon"><FlaskConical size={18} /></span><h2>Synthetic scenarios</h2></>;
}
