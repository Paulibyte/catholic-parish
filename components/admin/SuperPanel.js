'use client';
import { useState } from 'react';
import { api } from '../api';

export default function SuperPanel({ parishes }) {
  const [f, setF] = useState({ name: '', slug: '', diocese: '', address: '', adminName: '', adminEmail: '' });
  const [res, setRes] = useState(null); const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function create(e) {
    e.preventDefault(); setErr('');
    try { setRes(await api('/api/super/parishes', { body: f })); } catch (e) { setErr(e.message); }
  }
  async function manage(id) { await api('/api/auth/switch', { body: { parishId: id } }); window.location.href = '/admin'; }
  async function toggle(p) { await api('/api/super/parishes', { method: 'PATCH', body: { id: p.id, active: !p.active } }); location.reload(); }

  return (
    <>
      <div className="list">
        {parishes.map((p) => (
          <div className="row" key={p.id}>
            <div className="grow"><b>{p.name}</b> {!p.active && <span className="badge gray">Suspended</span>}
              <div className="muted small">/p/{p.slug} &middot; {p.members} members{p.diocese ? ` · ${p.diocese}` : ''}</div></div>
            <button className="btn ghost sm" onClick={() => manage(p.id)}>Manage</button>
            <button className="btn ghost sm" onClick={() => toggle(p)}>{p.active ? 'Suspend' : 'Activate'}</button>
          </div>
        ))}
      </div>

      <form className="card" onSubmit={create}>
        <h2>Add a parish</h2>
        <label>Parish name</label><input value={f.name} onChange={set('name')} placeholder="St Paul's Catholic Parish, Umuguma" required />
        <label>Short web name (optional)</label><input value={f.slug} onChange={set('slug')} placeholder="st-pauls-umuguma" />
        <label>Diocese</label><input value={f.diocese} onChange={set('diocese')} />
        <label>Address</label><input value={f.address} onChange={set('address')} />
        <label>Parish admin name</label><input value={f.adminName} onChange={set('adminName')} />
        <label>Parish admin email</label><input type="email" value={f.adminEmail} onChange={set('adminEmail')} required />
        {err && <div className="err">{err}</div>}
        <button className="btn" style={{ marginTop: 14 }}>Create parish</button>
        {res && (
          <div className="card" style={{ marginTop: 14, background: '#f3faf5' }}>
            <b>{res.parish.name}</b> created. Members join at <b>/p/{res.parish.slug}</b>.
            {res.tempPassword
              ? <p style={{ marginTop: 8 }}>Admin login: <b>{res.adminEmail}</b> / one-time password <b>{res.tempPassword}</b>. Share it privately; it is not shown again.</p>
              : <p style={{ marginTop: 8 }}>{res.adminEmail} already had an account and is now this parish&rsquo;s admin.</p>}
          </div>
        )}
      </form>
    </>
  );
}
