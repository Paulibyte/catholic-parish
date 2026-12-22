'use client';
import { useState } from 'react';
import { api } from './api';

export default function PasswordForm({ forced }) {
  const [f, setF] = useState({ current: '', next: '', again: '' });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  async function save(e) {
    e.preventDefault(); setErr('');
    if (f.next !== f.again) return setErr('The two new passwords do not match.');
    setBusy(true);
    try { await api('/api/me/password', { body: { current: f.current, next: f.next } }); window.location.href = '/app?pw=1'; }
    catch (e) { setErr(e.message); setBusy(false); }
  }
  return (
    <form className="card" onSubmit={save}>
      {!forced && <><label style={{ marginTop: 0 }}>Current password</label><input type="password" autoComplete="current-password" value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} /></>}
      <label style={forced ? { marginTop: 0 } : null}>New password</label><input type="password" autoComplete="new-password" value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} />
      <label>New password again</label><input type="password" autoComplete="new-password" value={f.again} onChange={(e) => setF({ ...f, again: e.target.value })} />
      <p className="small muted">At least 6 characters. Your other phones will be signed out.</p>
      {err && <div className="err">{err}</div>}
      <button className="btn block" disabled={busy}>{busy ? 'Saving\u2026' : 'Save password'}</button>
    </form>
  );
}
