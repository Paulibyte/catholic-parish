'use client';
import { useEffect, useState } from 'react';
import { api } from '../api';

const STATUS = [['draft', 'Draft (only staff see it)'], ['active', 'Active (members can give)'], ['paused', 'Paused (visible, no giving)'], ['completed', 'Completed']];

async function uploadPhotos(files, have) {
  const out = [];
  for (const f of [...files].slice(0, 10 - have)) {
    const form = new FormData(); form.append('kind', 'project-photo'); form.append('file', f);
    out.push(await api('/api/admin/upload', { form }));
  }
  return out;
}

function MemberPicker({ onPick }) {
  const [term, setTerm] = useState(''); const [hits, setHits] = useState([]);
  useEffect(() => {
    if (term.trim().length < 2) { setHits([]); return; }
    const t = setTimeout(() => fetch(`/api/admin/giving/members?q=${encodeURIComponent(term)}`).then((r) => r.json()).then((r) => setHits(Array.isArray(r) ? r : [])), 250);
    return () => clearTimeout(t);
  }, [term]);
  return <>
    <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search member by name or phone (optional)" />
    {hits.length > 0 && <div className="list" style={{ marginTop: 4 }}>{hits.map((h) => <div key={h.id} className="row" style={{ cursor: 'pointer' }} onClick={() => { onPick(h); setTerm(''); setHits([]); }}><b>{h.name}</b> <span className="small muted">{h.phone}</span></div>)}</div>}
  </>;
}

export default function ProjectEditor({ project: p0, updates, gifts, pledges, accounts, canEdit, canMoney }) {
  const [tab, setTab] = useState(canEdit ? 'details' : 'donations');
  const [p, setP] = useState({ ...p0, announce: !p0.announced });
  const [u, setU] = useState({ title: '', body: '', progress_pct: '', photos: [], urls: [], notify: true });
  const [don, setDon] = useState({ amount: '', method: 'cash', donor_name: '', user: null, paid_on: '', anonymous: false, message: '' });
  const [pl, setPl] = useState({ amount: '', due_on: '', name: '', user: null, phone: '' });
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [msg, setMsg] = useState('');
  const run = async (fn, m, reload = true) => { setErr(''); setBusy(true); try { await fn(); if (m) setMsg(m); if (reload) setTimeout(() => location.reload(), 900); } catch (e) { setErr(e.message); } finally { setBusy(false); } };
  const tabs = [...(canEdit ? [['details', 'Details'], ['progress', `Progress (${updates.length})`]] : []), ['donations', `Donations (${gifts.length})`], ['pledges', `Pledges (${pledges.length})`]];

  return (
    <>
      <div className="tabs" style={{ marginTop: 10 }}>{tabs.map(([k, l]) => <button key={k} className={`chip ${tab === k ? 'on' : ''}`} onClick={() => { setTab(k); setErr(''); setMsg(''); }}>{l}</button>)}</div>
      {msg && <div className="okmsg">{msg}</div>}
      {err && <div className="err">{err}</div>}

      {tab === 'details' && <form className="card" onSubmit={(e) => { e.preventDefault(); run(() => api('/api/admin/projects', { body: p }), 'Project saved.'); }}>
        <label style={{ marginTop: 0 }}>Title</label><input value={p.title} onChange={(e) => setP({ ...p, title: e.target.value })} />
        <label>Short summary (shown on the project card)</label><input value={p.summary} maxLength={300} onChange={(e) => setP({ ...p, summary: e.target.value })} placeholder="e.g. Replacing the leaking roof of the church before the rains." />
        <label>Full description</label><textarea rows={6} value={p.body} onChange={(e) => setP({ ...p, body: e.target.value })} placeholder={"What will be done, why it matters, the cost breakdown, the timeline\u2026"} />
        <div className="grid2">
          <div><label>Target (&#8358;)</label><input type="number" min="0" value={p.target} onChange={(e) => setP({ ...p, target: e.target.value })} placeholder="Blank = no fixed target" /></div>
          <div><label>Target date</label><input type="date" value={p.ends_on} onChange={(e) => setP({ ...p, ends_on: e.target.value })} /></div>
          <div><label>Status</label><select value={p.status} onChange={(e) => setP({ ...p, status: e.target.value })}>{STATUS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
          <div><label>Donations go into</label><select value={p.account_id} onChange={(e) => setP({ ...p, account_id: e.target.value })}><option value="">Main account</option>{accounts.map((a) => <option key={a.id} value={a.id}>{a.bank_name} {a.account_number}</option>)}</select></div>
        </div>
        <label>Photos (up to 10; the first is the cover)</label>
        <div className="upd-photos">{p.photoUrls.map((url, i) => <div key={url} style={{ position: 'relative' }}><img src={url} alt="" style={{ height: 90, border: i === 0 ? '3px solid var(--brand)' : 'none' }} /><button type="button" className="btn ghost sm" style={{ position: 'absolute', top: 2, right: 2, padding: '0 6px' }} onClick={() => setP({ ...p, photos: p.photos.filter((_, j) => j !== i), photoUrls: p.photoUrls.filter((_, j) => j !== i) })}>{'\u2715'}</button></div>)}</div>
        {p.photos.length < 10 && <input type="file" accept="image/*" multiple onChange={async (e) => { setBusy(true); try { const up = await uploadPhotos(e.target.files, p.photos.length); setP((x) => ({ ...x, photos: [...x.photos, ...up.map((a) => a.path)], photoUrls: [...x.photoUrls, ...up.map((a) => a.url)] })); } catch (er) { setErr(er.message); } setBusy(false); }} />}
        <label className="check"><input type="checkbox" checked={p.allow_pledges} onChange={(e) => setP({ ...p, allow_pledges: e.target.checked })} /> Members can make pledges</label>
        <label className="check"><input type="checkbox" checked={p.show_donors} onChange={(e) => setP({ ...p, show_donors: e.target.checked })} /> Show an honour roll of donors&rsquo; names</label>
        {p.show_donors && <label className="check"><input type="checkbox" checked={p.show_amounts} onChange={(e) => setP({ ...p, show_amounts: e.target.checked })} /> Show amounts on the honour roll</label>}
        {!p0.announced && <label className="check"><input type="checkbox" checked={p.announce} onChange={(e) => setP({ ...p, announce: e.target.checked })} /> Notify all parishioners when it becomes active</label>}
        <button className="btn" style={{ marginTop: 12 }} disabled={busy}>Save project</button>
      </form>}

      {tab === 'progress' && <>
        <form className="card" onSubmit={(e) => { e.preventDefault(); run(async () => { const r = await api('/api/admin/projects/updates', { body: { ...u, project_id: p0.id } }); setMsg(`Update posted${r.notified ? `, ${r.notified} supporters notified` : ''}.`); }, ''); }}>
          <h3 style={{ marginTop: 0 }}>Post a progress update</h3>
          <label>Title</label><input value={u.title} onChange={(e) => setU({ ...u, title: e.target.value })} placeholder="e.g. Roofing sheets delivered" />
          <label>Details</label><textarea rows={3} value={u.body} onChange={(e) => setU({ ...u, body: e.target.value })} />
          <label>Work done so far (%)</label><input type="number" min="0" max="100" value={u.progress_pct} onChange={(e) => setU({ ...u, progress_pct: e.target.value })} placeholder="Optional" />
          <label>Photos from the site</label>
          <div className="upd-photos">{u.urls.map((x) => <img key={x} src={x} alt="" />)}</div>
          <input type="file" accept="image/*" multiple onChange={async (e) => { setBusy(true); try { const up = await uploadPhotos(e.target.files, u.photos.length); setU((x) => ({ ...x, photos: [...x.photos, ...up.map((a) => a.path)], urls: [...x.urls, ...up.map((a) => a.url)] })); } catch (er) { setErr(er.message); } setBusy(false); }} />
          <label className="check"><input type="checkbox" checked={u.notify} onChange={(e) => setU({ ...u, notify: e.target.checked })} /> Notify everyone who has given or pledged</label>
          <button className="btn" style={{ marginTop: 10 }} disabled={busy}>Post update</button>
        </form>
        <ol className="steps">{updates.map((x) => <li key={x.id} className="done"><b>{x.title}</b> <span className="small muted">{x.at}{x.pct !== null ? ` \u00B7 ${x.pct}%` : ''}</span>
          {x.body && <div>{x.body}</div>}{x.photos.length > 0 && <div className="upd-photos">{x.photos.map((ph) => <img key={ph} src={ph} alt="" />)}</div>}
          <button className="btn ghost sm" onClick={() => confirm('Delete this update?') && run(() => api(`/api/admin/projects/updates?id=${x.id}`, { method: 'DELETE' }), 'Deleted.')}>Delete</button></li>)}</ol>
      </>}

      {tab === 'donations' && <>
        {canMoney && <form className="card" onSubmit={(e) => { e.preventDefault(); run(async () => { const r = await api('/api/admin/projects/record', { body: { ...don, user_id: don.user?.id, project_id: p0.id } }); setMsg(`Recorded. Receipt ${r.receipt_no}.`); }, ''); }}>
          <h3 style={{ marginTop: 0 }}>Record a donation received at the office</h3>
          {don.user ? <p><b>{don.user.name}</b> <button type="button" className="btn ghost sm" onClick={() => setDon({ ...don, user: null })}>Change</button></p> : <>
            <MemberPicker onPick={(h) => setDon({ ...don, user: h })} />
            <label>Or name</label><input value={don.donor_name} onChange={(e) => setDon({ ...don, donor_name: e.target.value })} placeholder='e.g. "Second collection, 3rd Sunday" or "CWO"' />
          </>}
          <div className="grid2">
            <div><label>Amount (&#8358;)</label><input type="number" min="1" value={don.amount} onChange={(e) => setDon({ ...don, amount: e.target.value })} /></div>
            <div><label>Paid by</label><select value={don.method} onChange={(e) => setDon({ ...don, method: e.target.value })}><option value="cash">Cash</option><option value="pos">POS</option><option value="cheque">Cheque</option><option value="transfer">Transfer</option></select></div>
            <div><label>Date</label><input type="date" value={don.paid_on} onChange={(e) => setDon({ ...don, paid_on: e.target.value })} /></div>
            <div><label>Message (optional)</label><input value={don.message} onChange={(e) => setDon({ ...don, message: e.target.value })} /></div>
          </div>
          <label className="check"><input type="checkbox" checked={don.anonymous} onChange={(e) => setDon({ ...don, anonymous: e.target.checked })} /> Anonymous on the honour roll</label>
          <button className="btn" style={{ marginTop: 10 }} disabled={busy}>Record &amp; issue receipt</button>
        </form>}
        <div className="card" style={{ padding: 8, overflowX: 'auto' }}><table className="tbl"><thead><tr><th>Date</th><th>Name</th><th>Amount</th><th>Method</th><th>Receipt</th></tr></thead><tbody>
          {gifts.map((g) => <tr key={g.id}><td className="small">{g.at}</td><td>{g.name}{g.anonymous && <span className="badge gray" style={{ marginLeft: 4 }}>anonymous</span>}{g.message && <div className="small muted">&ldquo;{g.message}&rdquo;</div>}</td><td><b>{g.amount}</b></td><td className="small">{g.method}</td>
            <td className="small">{g.status === 'paid' ? <a href={`/app/give/receipt/${g.id}`}>{g.receipt}</a> : <a href="/admin/giving">confirm in Giving</a>}</td></tr>)}
          {!gifts.length && <tr><td colSpan={5} className="small muted">No donations yet.</td></tr>}
        </tbody></table></div>
      </>}

      {tab === 'pledges' && <>
        {canMoney && <form className="card" onSubmit={(e) => { e.preventDefault(); run(() => api('/api/admin/projects/pledges', { body: { ...pl, user_id: pl.user?.id, project_id: p0.id } }), 'Pledge added.'); }}>
          <h3 style={{ marginTop: 0 }}>Add a pledge made at a launching or on paper</h3>
          {pl.user ? <p><b>{pl.user.name}</b> <button type="button" className="btn ghost sm" onClick={() => setPl({ ...pl, user: null })}>Change</button></p> : <>
            <MemberPicker onPick={(h) => setPl({ ...pl, user: h })} />
            <div className="grid2"><div><label>Or name</label><input value={pl.name} onChange={(e) => setPl({ ...pl, name: e.target.value })} /></div><div><label>Phone</label><input value={pl.phone} onChange={(e) => setPl({ ...pl, phone: e.target.value })} /></div></div>
          </>}
          <div className="grid2"><div><label>Amount (&#8358;)</label><input type="number" min="1" value={pl.amount} onChange={(e) => setPl({ ...pl, amount: e.target.value })} /></div><div><label>Due by</label><input type="date" value={pl.due_on} onChange={(e) => setPl({ ...pl, due_on: e.target.value })} /></div></div>
          <button className="btn" style={{ marginTop: 10 }} disabled={busy}>Add pledge</button>
        </form>}
        <div className="card" style={{ padding: 8, overflowX: 'auto' }}><table className="tbl"><thead><tr><th>Name</th><th>Pledged</th><th>Paid</th><th>Due</th><th>Status</th>{canMoney && <th />}</tr></thead><tbody>
          {pledges.map((x) => <tr key={x.id}><td>{x.name}<div className="small muted">{x.phone}{x.office ? ' \u00B7 office' : ''}</div></td><td>{x.amount}</td><td>{x.paid}</td><td className="small" style={x.overdue ? { color: '#c0392b', fontWeight: 600 } : null}>{x.due}{x.overdue ? ' (overdue)' : ''}</td>
            <td><span className={`badge ${x.status === 'fulfilled' ? '' : 'warn'}`}>{x.status}</span></td>
            {canMoney && <td style={{ whiteSpace: 'nowrap' }}>{x.status === 'open' ? <><button className="btn ghost sm" onClick={() => run(() => api('/api/admin/projects/pledges', { method: 'PATCH', body: { id: x.id, action: 'fulfil' } }), 'Marked fulfilled.')}>Fulfilled</button> <button className="btn ghost sm" onClick={() => confirm('Cancel this pledge?') && run(() => api('/api/admin/projects/pledges', { method: 'PATCH', body: { id: x.id, action: 'cancel' } }), 'Cancelled.')}>Cancel</button></>
              : <button className="btn ghost sm" onClick={() => run(() => api('/api/admin/projects/pledges', { method: 'PATCH', body: { id: x.id, action: 'reopen' } }), 'Reopened.')}>Reopen</button>}</td>}</tr>)}
          {!pledges.length && <tr><td colSpan={6} className="small muted">No pledges yet.</td></tr>}
        </tbody></table></div>
        <p className="small muted">Members who pledge in the app get a reminder a week before the due date and on the day. A pledge is marked fulfilled automatically once the member has given the full amount.</p>
      </>}
    </>
  );
}
