import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Activity, ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, CircleAlert, ClipboardList, FlaskConical,
  GitPullRequest, History, MessageSquare, Send, ShieldCheck, Sparkles } from 'lucide-react';
import { prdSchema, scenarios } from '../../../packages/shared/src/index.ts';
import type { Prd } from '../../../packages/shared/src/index.ts';
import { fmt, initials, localInput } from './api.ts';
import type { Detail, Entry, Ticket, User } from './api.ts';
import { Empty, ErrorBox, Pill } from './ui.tsx';

type Action = (path: string, payload?: unknown, method?: string) => Promise<Detail | null>;
type Submit = Parameters<Action>;
const tabs = [
  { key: 'conversation', name: 'Conversation', icon: MessageSquare },
  { key: 'evidence', name: 'Evidence', icon: FlaskConical },
  { key: 'product', name: 'Requirements', icon: BookOpen },
  { key: 'ownership', name: 'Ownership', icon: ClipboardList },
  { key: 'activity', name: 'Activity', icon: History },
] as const;
type Tab = typeof tabs[number]['key'];
const ticketStates = ['Open', 'In progress', 'Blocked', 'Done'];
const reviewers: User['role'][] = ['admin', 'pm'];
const investigators: User['role'][] = ['admin', 'pm', 'engineer'];

function DataList({ data, children, empty }: { data: Entry[]; children: (entry: Entry) => ReactNode; empty: string }) {
  return data.length ? <div className="data-list">{data.map(entry => <div key={entry.id}>{children(entry)}</div>)}</div> : <p className="muted">{empty}</p>;
}
function Section({ title, subtitle, children, action }: { title: string; subtitle?: string; children: ReactNode; action?: ReactNode }) {
  return <section className="panel card-pad stack"><div className="spread wrap"><div><h2>{title}</h2>{subtitle && <p className="muted">{subtitle}</p>}</div>{action}</div>{children}</section>;
}
function Disclosure({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return <details className="disclosure"><summary><span>{title}</span>{aside}<ChevronDown size={17} /></summary><div className="disclosure-body">{children}</div></details>;
}
function useForm(action: Action) {
  return async (event: FormEvent<HTMLFormElement>, make: (input: FormData) => Submit) => {
    event.preventDefault();
    const form = event.currentTarget;
    const [path, payload, method] = make(new FormData(form));
    if (await action(path, payload, method)) form.reset();
  };
}
function pretty(value: string) {
  try { return JSON.stringify(JSON.parse(value), null, 2); } catch { return value; }
}
function requestPath(data: Detail) { return '/requests/' + data.request.id; }

function Conversation({ data, user, busy, action, evidence }: { data: Detail; user: User; busy: boolean; action: Action; evidence: () => void }) {
  const path = requestPath(data);
  const [draft, setDraft] = useState('');
  const scenario = scenarios.find(item => item.id === data.request.scenario);
  const canUseSample = Boolean(scenario && scenario.id < 4 && data.messages.filter(item => item.author !== 'Agent').length < 2);
  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.trim()) return;
    if (await action(path + '/messages', { message: draft })) setDraft('');
  }
  const lastRun = data.runs[0];
  return <div className="detail-grid">
    <section className="panel conversation">
      <div className="panel-heading"><div className="heading-icon"><MessageSquare size={18} /></div><div><h2>Request thread</h2><p>{data.messages.length} messages</p></div></div>
      <div className="messages">{data.messages.map(message => <article key={message.id} className={'message ' + (message.author === 'Agent' ? 'agent-message' : '')}>
        <span className="avatar">{message.author === 'Agent' ? <Sparkles size={16} /> : initials(message.author)}</span>
        <div className="message-content"><div><strong>{message.author === 'Agent' ? 'Resolution agent' : message.author}</strong><time>{fmt(message.created_at)}</time></div><p>{message.body}</p></div>
      </article>)}</div>
      <form className="composer stack" onSubmit={send}><label htmlFor="reply">Add to the conversation</label>
        <textarea id="reply" rows={3} value={draft} placeholder="Share the missing details or ask a follow-up…" onChange={event => setDraft(event.target.value)} maxLength={6000} />
        <div className="spread wrap">{canUseSample ? <button type="button" className="text-button" disabled={busy} onClick={() => setDraft(scenario!.detail)}><FlaskConical size={15} /> Insert synthetic details</button>
          : <small className="muted">Messages are saved to this request.</small>}
          <button className="button primary" disabled={busy || !draft.trim()}><Send size={15} /> Send message</button></div>
      </form>
    </section>
    <div className="stack">
      <Section title="Triage summary" subtitle="Current classification">
        <div className="classification"><span className="heading-icon"><Activity size={18} /></span><div><strong className="capitalize">{data.request.classification}</strong><small>{Math.round(data.request.confidence * 100)}% confidence</small></div></div>
        <p className="body-copy">{data.request.reason || 'The agent has yet to classify this request.'}</p>
        {data.request.duplicate_of && <a href={'#request/' + data.request.duplicate_of}>Linked request #{data.request.duplicate_of}</a>}
        {lastRun?.error && <ErrorBox message={lastRun.error} />}
        <button className="button" disabled={busy} onClick={() => void action(path + '/reanalyze')}><Sparkles size={16} /> {lastRun?.status === 'Failed' ? 'Retry analysis' : 'Run analysis'}</button>
      </Section>
      <Section title="Evidence & safeguards" subtitle={scenario ? 'Synthetic assignment scenario' : 'Local workspace only'}>
        <p className="body-copy">{data.evidence.length} recorded evidence {data.evidence.length === 1 ? 'item' : 'items'}.</p>
        <button className="button" onClick={evidence}>View evidence <ArrowRight size={15} /></button>
        {user.role === 'requester' && <small className="muted">Sandbox tools require staff access.</small>}
      </Section>
    </div>
  </div>;
}

function EvidenceView({ data, user, action, busy }: { data: Detail; user: User; action: Action; busy: boolean }) {
  const path = requestPath(data);
  const [tool, setTool] = useState(investigators.includes(user.role) ? 'sandbox.dashboard' : 'knowledge.search');
  const [query, setQuery] = useState('');
  const [candidate, setCandidate] = useState('received_totals');
  const staff = investigators.includes(user.role);
  return <div className="detail-grid">
    <Section title="Evidence register" subtitle="Inspect observations, source snapshots, and candidate test results.">
      {!data.evidence.length && <Empty title="No evidence collected">Run an authorized inspection or ask the agent to gather evidence.</Empty>}
      {[...data.evidence].reverse().map(item => {
        const payload = JSON.parse(item.payload) as { diff?: string; results?: { id: string; pass: boolean; actual: number; expected: number }[]; pass?: boolean };
        return <Disclosure key={item.id} title={'E' + item.id + ' · ' + item.summary} aside={payload?.results && <Pill value={payload.pass ? 'Passed' : 'Tests failed'} />}>
          <small className="metadata">{item.tool} · {fmt(item.created_at)} · SHA-256 {item.digest.slice(0, 12)}</small>
          {payload?.diff ? <><h3>Local review diff</h3><pre className="code">{payload.diff}</pre><h3>Regression checks</h3>
            <div className="data-list">{payload.results?.map(result => <div className="spread wrap" key={result.id}><strong>{result.id}</strong><span>Expected {result.expected} · Actual {result.actual}</span><Pill value={result.pass ? 'Passed' : 'Failed'} /></div>)}</div></>
            : <pre className="code">{pretty(item.payload)}</pre>}
        </Disclosure>;
      })}
    </Section>
    <div className="stack"><Section title="Run a tool" subtitle="Server-approved synthetic tools.">
      <label>Tool<select value={tool} onChange={event => setTool(event.target.value)}>
        {staff && <><option value="sandbox.dashboard">Read dashboard API</option><option value="sandbox.collections">Read ledger</option>
          <option value="sandbox.logs">Read application logs</option><option value="sandbox.source">Read source</option><option value="sandbox.policy">Read dialing policy</option></>}
        <option value="knowledge.search">Search knowledge</option>
        {['engineer', 'admin'].includes(user.role) && <option value="sandbox.checkFix">Validate a candidate fix</option>}
      </select></label>
      {(tool === 'knowledge.search' || !staff) && <label>Query<input value={query} onChange={event => setQuery(event.target.value)} /></label>}
      {tool === 'sandbox.checkFix' && <label>Candidate<select value={candidate} onChange={event => setCandidate(event.target.value)}>
        <option value="received_totals">Sum actual payments</option><option value="settled_only">Sum settled payments only</option></select></label>}
      <button className="button primary" disabled={busy || ((tool === 'knowledge.search' || !staff) && !query.trim())}
        onClick={() => void action(path + '/tools', !staff || tool === 'knowledge.search' ? { name: 'knowledge.search', query }
          : tool === 'sandbox.checkFix' ? { name: tool, candidate } : { name: tool })}><FlaskConical size={16} /> Run tool</button>
    </Section><Section title="Tool trace"><DataList data={data.tools} empty="No tool calls yet.">{entry => {
      const toolRun = entry as Detail['tools'][number];
      return <><div className="spread wrap"><strong>{toolRun.tool}</strong><Pill value={toolRun.status} /></div><small>{toolRun.duration_ms} ms
        {toolRun.evidence_id ? ' · E' + toolRun.evidence_id : ''}{toolRun.error ? ' · ' + toolRun.error : ''}</small></>;
    }}</DataList></Section></div>
  </div>;
}

const prdSections = [
  ['users', 'Affected users'], ['alternatives', 'Alternatives'], ['dependencies', 'Dependencies'],
  ['edgeCases', 'Edge cases'], ['openQuestions', 'Open questions'], ['acceptanceCriteria', 'Acceptance criteria'],
] as const;
function PrdEditor({ prd, busy, save }: { prd?: Prd; busy: boolean; save: (content: Prd) => Promise<void> }) {
  const [error, setError] = useState('');
  const [metricCount, setMetricCount] = useState(prd?.metrics.length ?? 1);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const value = (key: string) => String(fields.get(key) ?? '').trim();
    const lists = Object.fromEntries(prdSections.map(([key]) => [key, value(key).split(/\r?\n/).map(item => item.trim()).filter(Boolean)]));
    const metrics = Array.from({ length: metricCount }, (_, index) => ({
      metric: value('metric-' + index), baseline: value('baseline-' + index) || 'TBD', target: value('target-' + index) || 'TBD',
    }));
    const parsed = prdSchema.safeParse({ problem: value('problem'), impact: value('impact'), ...lists, metrics });
    if (!parsed.success) {
      setError(parsed.error.issues.map(issue => issue.path.join('.') + ' · ' + issue.message).join(', '));
      return;
    }
    setError('');
    await save(parsed.data);
  }
  return <form className="stack prd-editor" onSubmit={submit}><ErrorBox message={error} />
    <label>Problem<textarea name="problem" rows={2} defaultValue={prd?.problem} maxLength={500} required /></label>
    <label>Business impact<textarea name="impact" rows={2} defaultValue={prd?.impact} maxLength={500} required /></label>
    <div className="form-grid">{prdSections.map(([key, label]) => <label key={key}>{label}
      <textarea name={key} placeholder="One item per line" rows={3} defaultValue={prd?.[key].join('\n')} required={key === 'acceptanceCriteria'} /></label>)}</div>
    <h3>Success metrics</h3>
    {Array.from({ length: metricCount }, (_, index) => <div className="form-grid" key={index}>
      <label>Metric {index + 1}<input name={'metric-' + index} defaultValue={prd?.metrics[index]?.metric} required /></label>
      <label>Baseline<input name={'baseline-' + index} placeholder="TBD" defaultValue={prd?.metrics[index]?.baseline} /></label>
      <label>Target<input name={'target-' + index} placeholder="TBD" defaultValue={prd?.metrics[index]?.target} /></label>
    </div>)}
    <div className="spread wrap"><button className="button" type="button" disabled={metricCount >= 6} onClick={() => setMetricCount(metricCount + 1)}>Add metric</button>
      {metricCount > 1 && <button className="button" type="button" onClick={() => setMetricCount(metricCount - 1)}>Remove last metric</button>}
      <button className="button primary" disabled={busy}>Save new version</button></div>
  </form>;
}

function ProductView({ data, user, busy, action }: { data: Detail; user: User; busy: boolean; action: Action }) {
  const path = requestPath(data);
  const form = useForm(action);
  const [version, setVersion] = useState<number | null>(null);
  const [editing, setEditing] = useState(false);
  const latest = data.prds[0];
  const prd = data.prds.find(item => item.version === version) ?? latest;
  const approval = data.approvals.find(item => item.version === prd?.version);
  const blocked = data.conflicts.some(item => !item.resolution);
  const reviewer = reviewers.includes(user.role);
  async function save(content: Prd) {
    if (await action(path + '/prds', { basedOn: latest?.version ?? 0, content })) {
      setVersion(null);
      setEditing(false);
    }
  }
  return <div className="detail-grid">
    <div className="stack">
      <Section title="Product requirements" subtitle="Review versioned scope, acceptance criteria, and outcomes." action={reviewer &&
        <button className="button" disabled={busy} onClick={() => void action(path + '/generate-prd')}><Sparkles size={16} /> Generate draft</button>}>
        {prd ? <>
          <div className="spread wrap"><label className="compact-label">Version <select value={prd.version} onChange={event => { setVersion(Number(event.target.value)); setEditing(false); }}>
            {data.prds.map(item => <option key={item.version} value={item.version}>Version {item.version}</option>)}</select></label>
            <Pill value={approval?.decision ?? 'Awaiting approval'} /></div>
          <div className="prd-content"><div><h3>Problem</h3><p>{prd.content.problem}</p></div><div><h3>Business impact</h3><p>{prd.content.impact}</p></div>
            {prdSections.map(([key, label]) => <div key={key}><h3>{label}</h3>{prd.content[key].length ? <ul>{prd.content[key].map((item, index) => <li key={index}>{item}</li>)}</ul> : <p>None recorded.</p>}</div>)}
            <div><h3>Success metrics</h3><div className="data-list">{prd.content.metrics.map((item, index) => <div key={index}>
              <strong>{item.metric}</strong><p>Baseline · {item.baseline}</p><p>Target · {item.target}</p></div>)}</div></div></div>
          {approval && <p className="metadata">{approval.decision} by {approval.actor} · {fmt(approval.created_at)}{approval.comment && ' · ' + approval.comment}</p>}
          {reviewer && prd.version === latest?.version && <div className="stack">
            <button className="button" disabled={busy} onClick={() => setEditing(!editing)}>Edit as new version</button>
            {editing && <PrdEditor key={prd.version} prd={prd.content} busy={busy} save={save} />}
            {!approval && <form className="stack approve-form" onSubmit={event => void form(event, input => [
              path + '/prds/' + prd.version + '/approve', { decision: input.get('decision'), comment: input.get('comment') },
            ])}><div className="form-grid"><label>Decision<select name="decision"><option>Approved</option><option>Rejected</option></select></label>
              <label>Review note<input name="comment" placeholder="Optional review note" /></label></div>
              <button className="button primary" disabled={busy || blocked}><Check size={16} /> Record review</button>
              {blocked && <small className="muted">Resolve open conflicts before recording the review.</small>}</form>}
          </div>}
        </> : <><Empty title="No requirements draft">Clarify the requested outcome in the conversation to begin.</Empty>
          {reviewer && <button className="button" disabled={busy} onClick={() => setEditing(!editing)}>Write initial draft</button>}
          {reviewer && editing && <PrdEditor busy={busy} save={save} />}</>}
      </Section>
      <Section title="Stakeholder submissions">
        <form className="stack" onSubmit={event => void form(event, input => [path + '/requirements', Object.fromEntries(input)])}>
          <div className="form-grid"><label>Requirement field<input name="field" placeholder="e.g. Customer phone visibility" maxLength={240} required /></label>
            <label>Stakeholder position<input name="value" maxLength={240} required /></label></div>
          <button className="button" disabled={busy}>Record position</button></form>
        <DataList data={data.requirements} empty="No stakeholder submissions yet.">{entry => {
          const row = entry as Detail['requirements'][number];
          return <><strong>{row.field}</strong><p>{row.value}</p><small>{row.actor} · {fmt(row.created_at)}</small></>;
        }}</DataList>
      </Section>
    </div>
    <Section title="Stakeholder conflicts" subtitle="Resolve competing requirements before approving a PRD.">
      {!data.conflicts.length && <p className="muted">No conflicts on this request.</p>}
      {data.conflicts.map(item => <article className="conflict stack" key={item.id}><div className="spread wrap"><strong>{item.field}</strong><Pill value={item.resolution ? 'Resolved' : 'Conflict'} /></div>
        <div className="conflict-claims"><div><small>{item.first_actor}</small><p>{item.first_value}</p></div><div><small>{item.second_actor}</small><p>{item.second_value}</p></div></div>
        {item.resolution ? <p className="body-copy">{item.resolution}</p> : reviewer && <form className="stack" onSubmit={event => void form(event, input => [
          '/conflicts/' + item.id + '/resolve', { resolution: input.get('resolution') },
        ])}><label>Decision and rationale<textarea name="resolution" rows={2} required /></label><button className="button" disabled={busy}>Resolve conflict</button></form>}
      </article>)}
    </Section>
  </div>;
}

function TicketCard({ item, people, edit, busy, action }: { item: Ticket; people: User[]; edit: boolean; busy: boolean; action: Action }) {
  const form = useForm(action);
  return <Disclosure title={'Ticket #' + item.id + ' · ' + item.title} aside={<Pill value={item.status} />}>
    <small className="metadata">PRD v{item.prd_version} · {item.owner ?? 'Unassigned'}{item.due_at ? ' · Due ' + fmt(item.due_at) : ''}</small>
    <p className="body-copy">{item.description}</p>{item.blocker && <p className="body-copy">Blocker · {item.blocker}</p>}
    {edit && <form className="stack" onSubmit={event => void form(event, input => [
      '/tickets/' + item.id, { status: input.get('status'), ownerId: input.get('ownerId') || null, blocker: input.get('blocker'),
        dueAt: input.get('dueAt') ? new Date(String(input.get('dueAt'))).toISOString() : null }, 'PATCH',
    ])}>
      <div className="form-grid"><label>Status<select name="status" defaultValue={item.status}>{ticketStates.map(status => <option key={status}>{status}</option>)}</select></label>
        <label>Owner<select name="ownerId" defaultValue={item.owner_id ?? ''}><option value="">Unassigned</option>{people.filter(person => person.role !== 'requester')
          .map(person => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
        <label>Due date<input name="dueAt" type="datetime-local" defaultValue={item.due_at ? localInput(item.due_at) : ''} /></label><label>Blocker<input name="blocker" defaultValue={item.blocker} /></label></div>
      <button className="button" disabled={busy}>Save ticket</button>
    </form>}
  </Disclosure>;
}

function OwnershipView({ data, user, people, busy, action }: { data: Detail; user: User; people: User[]; busy: boolean; action: Action }) {
  const path = requestPath(data);
  const form = useForm(action);
  const staff = investigators.includes(user.role);
  const reviewer = reviewers.includes(user.role);
  const canVerify = reviewer || user.id === data.request.requester_id;
  const latest = data.prds[0];
  const canCreate = Boolean(latest && data.approvals.some(item => item.version === latest.version && item.decision === 'Approved') && !data.conflicts.some(item => !item.resolution));
  return <div className="detail-grid"><div className="stack">
    <Section title="Engineering tickets" subtitle="Track owners, progress, and blockers." action={staff &&
      <button className="button" onClick={() => void action(path + '/tickets')} disabled={busy || !canCreate}><GitPullRequest size={16} /> Create tickets</button>}>
      {!data.tickets.length && <Empty title="No tickets yet">Approve the current requirements version to create engineering tickets.</Empty>}
      {data.tickets.map(item => <TicketCard key={item.id + '-' + item.status + '-' + item.owner_id + '-' + item.due_at} item={item} people={people} edit={staff} busy={busy} action={action} />)}
    </Section>
    <Section title="Follow-ups" subtitle="Tracked reminders in the local workspace.">
      {reviewer && <form className="stack" onSubmit={event => void form(event, input => [path + '/followups', {
        targetId: input.get('targetId'), body: input.get('body'), dueAt: new Date(String(input.get('dueAt'))).toISOString(),
      }])}><div className="form-grid"><label>Team member<select name="targetId" required><option value="">Choose a recipient</option>
        {people.filter(person => person.role !== 'requester' || person.id === data.request.requester_id)
          .map(person => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
        <label>Due at<input name="dueAt" type="datetime-local" required /></label></div>
        <label>Follow-up message<input name="body" required /></label><button className="button" disabled={busy}>Schedule in-app follow-up</button></form>}
      <DataList data={data.followups} empty="No follow-ups scheduled.">{entry => {
        const item = entry as Detail['followups'][number];
        return <><div className="spread wrap"><strong>{item.body}</strong><Pill value={item.status} /></div><small>{item.target} · {fmt(item.due_at)}</small>
          {item.status !== 'Completed' && (reviewer || item.target_id === user.id) &&
            <button className="button small" disabled={busy} onClick={() => void action('/followups/' + item.id + '/complete')}>Mark complete</button>}</>;
      }}</DataList>
    </Section>
  </div><div className="stack">
    <Section title="Requester verification" subtitle="Confirm the outcome or reopen the request.">
      {canVerify && ['Verifying', 'Resolved', 'Escalated'].includes(data.request.status)
        ? <form className="stack" onSubmit={event => void form(event, input => [path + '/verify', Object.fromEntries(input)])}>
          <label>Outcome<select name="decision">{data.request.status === 'Verifying' && <option>Resolved</option>}<option>Reopened</option></select></label>
          <label>Verification note<textarea name="note" rows={3} required /></label><button className="button primary" disabled={busy}>Record outcome</button></form>
        : <p className="muted">Verification is available to the requester or a reviewer when the work is ready.</p>}
    </Section>
    <Section title="Link duplicate" subtitle="Confirm the primary request ID.">
      <form className="stack" onSubmit={event => void form(event, input => [path + '/duplicate', { targetId: input.get('targetId') }])}>
        <label>Primary request number<input name="targetId" type="number" min="1" required /></label><button className="button" disabled={busy}>Link request</button></form>
    </Section>
  </div></div>;
}

function ActivityView({ data, busy, action }: { data: Detail; busy: boolean; action: Action }) {
  const path = requestPath(data);
  const form = useForm(action);
  return <div className="detail-grid"><div className="stack">
    <Section title="Audit trail" subtitle="Actor, timestamp, and details for workspace actions.">
      {data.audit.map(item => <Disclosure key={item.id} title={item.action} aside={<small>{fmt(item.created_at)}</small>}>
        <small className="metadata">{item.actor}</small><pre className="code">{pretty(item.metadata)}</pre></Disclosure>)}
    </Section>
  </div><div className="stack">
    <Section title="Classification history">
      <DataList data={data.changes} empty="No classification changes yet.">{entry => {
        const change = entry as Detail['changes'][number];
        return <><strong className="capitalize">{change.old_class} → {change.new_class}</strong><p>{change.reason}</p><small>{Math.round(change.confidence * 100)}% · {fmt(change.created_at)}</small></>;
      }}</DataList>
    </Section>
    <Section title="Agent runs">
      <DataList data={data.runs} empty="No agent runs yet.">{entry => {
        const run = entry as Detail['runs'][number];
        return <><div className="spread wrap"><strong>{run.model}</strong><Pill value={run.status} /></div>
          <small>{run.duration_ms ?? 0} ms · {run.calls} model calls · {run.input_tokens} in / {run.output_tokens} out</small>{run.error && <p>{run.error}</p>}</>;
      }}</DataList>
    </Section>
    <Section title="Agent feedback"><form className="stack" onSubmit={event => void form(event, input => [path + '/feedback', {
      rating: Number(input.get('rating')), comment: input.get('comment'),
    }])}><label>Rating<select name="rating" defaultValue="3">{[1, 2, 3, 4, 5].map(rating => <option key={rating}>{rating}</option>)}</select></label>
      <label>Correction or comment<textarea name="comment" rows={3} required /></label><button className="button" disabled={busy}>Save feedback</button></form>
      <DataList data={data.feedback} empty="No feedback yet.">{entry => {
        const item = entry as Detail['feedback'][number];
        return <><strong>{item.actor} · {item.rating}/5</strong><p>{item.comment}</p></>;
      }}</DataList>
    </Section>
  </div></div>;
}

export function RequestView({ data, user, people, busy, action, back }: { data: Detail; user: User; people: User[]; busy: boolean; action: Action; back: () => void }) {
  const [tab, setTab] = useState<Tab>('conversation');
  const request = data.request;
  return <>
    <button className="text-button back" onClick={back}><ArrowLeft size={16} /> Back to requests</button>
    <div className="request-heading">
      <div><div className="request-meta"><span>REQ-{String(request.id).padStart(3, '0')}</span>{request.scenario && <span><FlaskConical size={14} /> Synthetic scenario</span>}</div><h1>{request.title}</h1></div>
      <Pill value={request.status} />
    </div>
    {data.conflicts.some(conflict => !conflict.resolution) && <div className="conflict-banner"><CircleAlert size={17} /> Unresolved stakeholder conflict
      <button className="text-button" onClick={() => setTab('product')}>Review conflict <ArrowRight size={14} /></button></div>}
    {request.status === 'Verifying' && <div className="activity-banner"><ShieldCheck size={17} /> Ready for human verification
      <button className="text-button" onClick={() => setTab('ownership')}>Review outcome <ArrowRight size={14} /></button></div>}
    <nav className="tabs" aria-label="Request sections">{tabs.map(({ key, name, icon: Icon }) =>
      <button aria-current={tab === key ? 'page' : undefined} key={key} className={tab === key ? 'active' : ''} onClick={() => setTab(key)}><Icon size={17} />{name}
        {key === 'evidence' && data.evidence.length > 0 && <span>{data.evidence.length}</span>}</button>)}</nav>
    {tab === 'conversation' && <Conversation data={data} user={user} busy={busy} action={action} evidence={() => setTab('evidence')} />}
    {tab === 'evidence' && <EvidenceView data={data} user={user} busy={busy} action={action} />}
    {tab === 'product' && <ProductView data={data} user={user} busy={busy} action={action} />}
    {tab === 'ownership' && <OwnershipView data={data} user={user} people={people} busy={busy} action={action} />}
    {tab === 'activity' && <ActivityView data={data} busy={busy} action={action} />}
  </>;
}
