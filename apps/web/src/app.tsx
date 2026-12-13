import { useCallback, useEffect, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Activity, ArrowLeft, ArrowRight, BookOpen, CircleCheck, ClipboardList, Clock3, FlaskConical,
  Inbox, LayoutDashboard, ListFilter, LogOut, Menu, Plus, Search, ShieldCheck, Sparkles, X } from 'lucide-react';
import { statuses } from '../../../packages/shared/src/index.ts';
import { api, ApiError, errorText, fmt, initials } from './api.ts';
import type { Detail, Doc, Health, Overview, RequestItem, User } from './api.ts';
import { Empty, ErrorBox, Loading, Logo, PageTitle, Pill, RequestTable, ScenarioList, ScenarioTitle } from './ui.tsx';
import { RequestView } from './request.tsx';

const nav = [
  { key: 'overview', title: 'Overview', icon: LayoutDashboard },
  { key: 'requests', title: 'Requests', icon: Inbox },
  { key: 'knowledge', title: 'Knowledge base', icon: BookOpen },
  { key: 'scenarios', title: 'Scenario lab', icon: FlaskConical },
] as const;
const roleNames = { admin: 'Administrator', pm: 'Product manager', engineer: 'Engineer', requester: 'Requester' };
type Page = typeof nav[number]['key'] | 'detail';
const readLocation = () => {
  const path = window.location.hash.slice(1);
  const match = /^request\/(\d+)$/.exec(path);
  return match ? { page: 'detail' as const, id: Number(match[1]) }
    : { page: nav.find(item => item.key === path)?.key ?? 'overview', id: null };
};

function Login({ onLogin, health }: { onLogin: (user: User) => void; health: Health | null }) {
  const [demo, setDemo] = useState<Pick<User, 'name' | 'role' | 'email'>[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { api<typeof demo>('/auth/demo-users').then(setDemo).catch(e => setError(errorText(e))); }, []);
  async function login(email: string, password: string) {
    setBusy(true);
    setError('');
    try { onLogin(await api<User>('/auth/login', 'POST', { email, password })); }
    catch (e) { setError(errorText(e)); }
    finally { setBusy(false); }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    void login(String(data.get('email')), String(data.get('password')));
  }
  return <main className="signin">
    <section className="signin-story">
      <Logo />
      <div><span className="signin-kicker"><Sparkles size={15} /> Product & engineering workspace</span>
        <h1>Every request.<br />A clear next step.</h1><p>Investigate issues, develop requirements, and track decisions from the first report through verification.</p></div>
      <span className="signin-scope"><ShieldCheck size={17} /> Synthetic collection workspace</span>
    </section>
    <section className="signin-panel"><div className="signin-form">
      <span className="heading-icon"><LogOut size={19} /></span><h2>Open your workspace</h2>
      <p>Sign in as a demo team member to explore the {health?.mode === 'live' ? 'Gemini-assisted' : 'offline synthetic'} workflows.</p>
      <ErrorBox message={error} />
      <div className="demo-accounts">{[...demo].sort((a, b) => Number(b.role === 'admin') - Number(a.role === 'admin')).map(user =>
        <button className="account-button" key={user.email} disabled={busy} onClick={() => void login(user.email, 'resolution-demo')}>
          <span className={'avatar ' + user.role}>{initials(user.name)}</span><span><strong>{roleNames[user.role]}</strong><small>{user.name}</small></span><ArrowRight size={16} />
        </button>)}</div>
      <details className="manual-login"><summary>Sign in with email</summary>
        <form className="stack" onSubmit={submit}><label>Email<input type="email" name="email" autoComplete="username" required /></label>
          <label>Password<input type="password" name="password" autoComplete="current-password" required /></label>
          <button className="button primary" disabled={busy}>Sign in</button></form></details>
    </div></section>
  </main>;
}

function OverviewPage({ data, open, create, go, launch, busy, canLaunch }: {
  data: Overview; open: (id: number) => void; create: () => void; go: (page: Page) => void;
  launch: (id: number) => void; busy: boolean; canLaunch: boolean;
}) {
  const count = (...values: string[]) => data.byStatus.filter(item => values.includes(item.status)).reduce((sum, item) => sum + item.count, 0);
  const stats = [
    { title: 'Total requests', value: data.byStatus.reduce((sum, item) => sum + item.count, 0), icon: Inbox, color: 'indigo', text: 'All requests in your queue' },
    { title: 'In progress', value: count('Investigating', 'Drafting', 'In progress', 'Verifying', 'Reopened'), icon: Activity, color: 'teal', text: 'Investigation through verification' },
    { title: 'Awaiting approval', value: count('Awaiting approval'), icon: Clock3, color: 'amber', text: 'Requirements ready for review' },
    { title: 'Resolved', value: count('Resolved'), icon: CircleCheck, color: 'green', text: 'Verified by a team member' },
  ];
  return <>
    <PageTitle eyebrow="PRODUCT & ENGINEERING" title="Workspace overview" action={<button className="button primary" onClick={create}><Plus size={18} /> New request</button>}>
      Triage incoming requests, review evidence, and follow work through to resolution.
    </PageTitle>
    <div className="stats">{stats.map(({ title, value, icon: Icon, color, text }) => <article key={title} className="stat">
      <div className="stat-head"><span>{title}</span><span className={'stat-icon ' + color}><Icon size={19} /></span></div>
      <strong>{value}</strong><small>{text}</small>
    </article>)}</div>
    {data.followups.length > 0 && <section className="panel due-panel"><div className="panel-heading"><Clock3 size={18} /><h2>Due follow-ups</h2></div>
      {data.followups.map(item => <button key={item.id} className="followup-link" onClick={() => open(item.request_id)}><strong>{item.title}</strong><span>{item.body}</span><small>{fmt(item.due_at)}</small><ArrowRight size={17} /></button>)}</section>}
    <div className="overview-grid">
      <section className="panel"><div className="panel-heading spread"><div><h2>Recent requests</h2><p>Latest activity across your queue</p></div>
        <button className="button small" onClick={() => go('requests')}>View all <ArrowRight size={15} /></button></div>
        <RequestTable rows={data.recent} open={open} create={create} />
      </section>
      <section className="panel"><div className="panel-heading scenario-heading"><ScenarioTitle /></div>
        <p className="section-note">Launch an assignment scenario in the local sandbox.</p><ScenarioList launch={launch} busy={busy} enabled={canLaunch} />
      </section>
    </div>
  </>;
}

function RequestsPage({ open, create }: { open: (id: number) => void; create: () => void }) {
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ rows: RequestItem[]; count: number } | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let current = true;
    const query = new URLSearchParams({ page: String(page), q: search });
    if (filter) query.set('status', filter);
    setError('');
    setData(null);
    api<NonNullable<typeof data>>('/requests?' + query).then(result => { if (current) setData(result); })
      .catch(e => { if (current) setError(errorText(e)); });
    return () => { current = false; };
  }, [page, search, filter]);
  return <>
    <PageTitle title="Requests" action={<button className="button primary" onClick={create}><Plus size={18} /> New request</button>}>
      Browse decisions and track reported issues.
    </PageTitle>
    <section className="panel">
      <div className="list-controls"><label className="search-control"><Search size={17} /><input aria-label="Search requests" value={search} placeholder="Search by title…" onChange={event => { setPage(1); setSearch(event.target.value); }} /></label>
        <label className="filter-control"><ListFilter size={17} /><select aria-label="Filter request status" value={filter} onChange={event => { setPage(1); setFilter(event.target.value); }}><option value="">All statuses</option>{statuses.map(status => <option key={status}>{status}</option>)}</select></label></div>
      <ErrorBox message={error} />
      {!data && !error && <Loading />}
      {data && <><RequestTable rows={data.rows} open={open} /><div className="pagination"><span>{data.count} requests</span>
        <button className="button small" disabled={page <= 1} onClick={() => setPage(page - 1)}><ArrowLeft size={15} /> Previous</button>
        <button className="button small" disabled={page * 30 >= data.count} onClick={() => setPage(page + 1)}>Next <ArrowRight size={15} /></button></div></>}
    </section>
  </>;
}

function KnowledgePage({ canEdit }: { canEdit: boolean }) {
  const [search, setSearch] = useState('');
  const [docs, setDocs] = useState<Doc[] | null>(null);
  const [error, setError] = useState('');
  const [edit, setEdit] = useState(false);
  const [saving, setSaving] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let current = true;
    api<Doc[]>('/knowledge?q=' + encodeURIComponent(search)).then(result => { if (current) { setDocs(result); setError(''); } })
      .catch(e => { if (current) setError(errorText(e)); });
    return () => { current = false; };
  }, [search, revision]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api('/knowledge', 'POST', Object.fromEntries(new FormData(event.currentTarget)));
      setSearch('');
      setRevision(revision + 1);
      setEdit(false);
    } catch (e) { setError(errorText(e)); }
    finally { setSaving(false); }
  }
  return <>
    <PageTitle title="Knowledge base" action={canEdit && <button className="button primary" onClick={() => setEdit(!edit)}><Plus size={17} /> Add source version</button>}>
      Search business rules, previous issues, and product documentation.
    </PageTitle>
    <ErrorBox message={error} />
    {edit && <form className="panel card-pad stack" onSubmit={submit}><div className="form-grid">
      <label>Source key<input name="key" placeholder="call-notes" pattern="[a-z0-9-]+" required /></label>
      <label>Source title<input name="title" required /></label><label>Source type<input name="kind" placeholder="Product guideline" required /></label>
      </div><label>Source content<textarea name="content" rows={3} required /></label><button disabled={saving} className="button primary">Save source</button></form>}
    <label className="search-control knowledge-search"><Search size={18} /><input placeholder="Search sources…" aria-label="Search sources" value={search} onChange={event => setSearch(event.target.value)} /></label>
    {!docs && !error && <Loading />}
    {docs && (docs.length ? <div className="knowledge-grid">{docs.map(doc => <article key={doc.id} className="panel card-pad">
      <div className="spread"><span className="heading-icon"><BookOpen size={17} /></span><Pill value={doc.superseded_at ? 'Superseded' : 'Current'} /></div>
      <h2>{doc.title}</h2><p className="body-copy">{doc.content}</p><div className="metadata">{doc.kind} · {doc.trust} · v{doc.version}</div>
      <div className="metadata">Effective {fmt(doc.effective_at)}{doc.superseded_at && ' · Superseded ' + fmt(doc.superseded_at)}</div>
    </article>)}</div> : <section className="panel"><Empty title="No matching sources">Try different keywords.</Empty></section>)}
  </>;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [health, setHealth] = useState<Health | null>(null);
  const [starting, setStarting] = useState(true);
  const [view, setView] = useState(readLocation);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [people, setPeople] = useState<User[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [newRequest, setNewRequest] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    const refreshLocation = () => { setView(readLocation()); setMenuOpen(false); setError(''); };
    window.addEventListener('hashchange', refreshLocation);
    api<Health>('/health').then(setHealth).catch(() => {});
    api<User>('/auth/me').then(setUser).catch(e => { if (!(e instanceof ApiError) || e.status !== 401) setError(errorText(e)); })
      .finally(() => setStarting(false));
    return () => window.removeEventListener('hashchange', refreshLocation);
  }, []);
  useEffect(() => { if (user) api<User[]>('/people').then(setPeople).catch(e => setError(errorText(e))); }, [user]);
  useEffect(() => {
    if (!user) return;
    let active = true;
    if (view.page === 'overview') {
      setOverview(null);
      api<Overview>('/overview').then(data => { if (active) setOverview(data); }).catch(e => { if (active) setError(errorText(e)); });
    }
    if (view.page === 'detail' && view.id) {
      api<Detail>('/requests/' + view.id).then(data => { if (active) setDetail(data); }).catch(e => { if (active) setError(errorText(e)); });
    }
    return () => { active = false; };
  }, [user, view]);
  const go = (page: Page) => { window.location.hash = page; setMenuOpen(false); };
  const open = (id: number) => { window.location.hash = 'request/' + id; };
  const action = useCallback(async (path: string, payload: unknown = {}, method = 'POST') => {
    setBusy(true);
    setError('');
    try {
      const result = await api<Detail>(path, method, payload);
      setDetail(result);
      if (result.run?.error) setError(result.run.error.message);
      return result;
    } catch (e) {
      setError(errorText(e));
      if (e instanceof ApiError && e.status === 401) setUser(null);
      return null;
    } finally { setBusy(false); }
  }, []);
  async function launch(id: number) {
    const result = await action('/demo/scenarios/' + id + '/run');
    if (result) open(result.request.id);
  }
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = await action('/requests', Object.fromEntries(new FormData(event.currentTarget)));
    if (result) { setNewRequest(false); open(result.request.id); }
  }
  async function logout() {
    try { await api('/auth/logout', 'POST'); setUser(null); setDetail(null); go('overview'); }
    catch (e) { setError(errorText(e)); }
  }
  const modal = (children: ReactNode) => <div className="overlay" onClick={() => { if (!busy) setNewRequest(false); }}>
    <form className="modal stack" role="dialog" aria-modal="true" aria-labelledby="new-title" onClick={event => event.stopPropagation()} onSubmit={create}>
      <div className="spread"><h2 id="new-title">New request</h2><button type="button" className="icon-button" aria-label="Close new request" disabled={busy} onClick={() => setNewRequest(false)}><X size={20} /></button></div>
      <p>Describe what happened or what you need to achieve.</p><ErrorBox message={error} />{children}
      <div className="form-actions"><button className="button" type="button" disabled={busy} onClick={() => setNewRequest(false)}>Cancel</button>
        <button className="button primary" disabled={busy}><Plus size={17} /> {busy ? 'Submitting…' : 'Submit request'}</button></div>
    </form></div>;
  if (starting) return <Loading />;
  if (!user) return <Login health={health} onLogin={value => { setError(''); setUser(value); }} />;
  const currentNav = nav.find(item => item.key === view.page)?.title ?? 'Requests';
  return <div className="shell">
    <aside className={'sidebar ' + (menuOpen ? 'open' : '')}>
      <Logo />
      <div className="workspace-selector"><span className="workspace-mark"><LayersIcon /></span><div><strong>Product Operations</strong><small>Local workspace</small></div></div>
      <nav aria-label="Workspace"><div className="nav-label">WORKSPACE</div>{nav.map(({ key, title, icon: Icon }) => {
        const active = key === view.page || (key === 'requests' && view.page === 'detail');
        return <button key={key} className={'nav-item ' + (active ? 'active' : '')} aria-current={active ? 'page' : undefined} onClick={() => go(key)}><Icon size={18} />{title}</button>;
      })}</nav>
      <div className="side-bottom"><div className="scope-card"><span className="scope-dot" /><div><strong>{health?.mode === 'live' ? 'Live Gemini mode' : 'Synthetic demo mode'}</strong><small>{health?.mode === 'live' ? health.model ?? 'Model needs setup' : 'Local fixtures and evidence'}</small></div></div>
        <div className="profile"><span className={'avatar ' + user.role}>{initials(user.name)}</span><div><strong>{user.name}</strong><small>{roleNames[user.role]}</small></div><button className="icon-button" aria-label="Sign out" title="Switch team member or sign out" onClick={() => void logout()}><LogOut size={16} /></button></div></div>
    </aside>
    <div className="workspace">
      <header className="topbar"><div><button className="icon-button menu-toggle" aria-label="Toggle navigation" onClick={() => setMenuOpen(!menuOpen)}><Menu size={21} /></button>
        <span>Workspace</span><span className="breadcrumb-slash">/</span><strong>{currentNav}</strong></div>
        <button className="header-command" onClick={() => go('requests')} aria-label="Find requests"><Search size={17} /><span>Find requests</span></button>
      </header>
      <main className="content">
        {error && !newRequest && <ErrorBox message={error} />}
        {busy && !newRequest && <div className="activity-banner" role="status"><Sparkles size={16} className="pulse" /> Processing workspace action…</div>}
        {view.page === 'overview' && (overview ? <OverviewPage data={overview} open={open} create={() => setNewRequest(true)} go={go} launch={id => void launch(id)} busy={busy} canLaunch={user.role === 'admin'} />
          : !error && <Loading />)}
        {view.page === 'requests' && <RequestsPage open={open} create={() => setNewRequest(true)} />}
        {view.page === 'knowledge' && <KnowledgePage canEdit={['admin', 'pm'].includes(user.role)} />}
        {view.page === 'scenarios' && <><PageTitle title="Scenario lab">Run the five assignment scenarios against the synthetic collection workspace.</PageTitle>
          <section className="panel lab-panel"><div className="panel-heading scenario-heading"><ScenarioTitle /></div><ScenarioList launch={id => void launch(id)} busy={busy} enabled={user.role === 'admin'} /></section></>}
        {view.page === 'detail' && (detail?.request.id === view.id ? <RequestView key={view.id} data={detail} user={user} people={people} busy={busy}
          action={action} back={() => go('requests')} /> : !error && <Loading label="Loading request…" />)}
      </main>
    </div>
    {newRequest && modal(<><label>Request title<input autoFocus name="title" placeholder="e.g. Dashboard totals are incorrect" maxLength={240} required /></label>
      <label>What happened?<textarea name="message" placeholder="Include affected users, expected behavior, and what you observed." rows={5} maxLength={6000} required /></label></>)}
  </div>;
}
function LayersIcon() { return <ClipboardList size={18} />; }
