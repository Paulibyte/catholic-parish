'use client';
import { useState } from 'react';
import { api } from './api';

export function LoginForm({ parish, next }) {
  const [f, setF] = useState({ login: '', password: '' });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const r = await api('/api/auth/login', { body: { ...f, parish } });
      const safe = typeof next === 'string' && /^\/(app|admin|super)(\/|$|\?)/.test(next); // only our own pages, never //other-site
      window.location.href = safe && r.next === '/app' ? next : r.next;
    } catch (e) { setErr(e.message); setBusy(false); }
  }
  return (
    <form onSubmit={submit}>
      <label>Email or phone number</label>
      <input value={f.login} onChange={(e) => setF({ ...f, login: e.target.value })} autoComplete="username" required />
      <label>Password</label>
      <input type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete="current-password" required />
      {err && <div className="err">{err}</div>}
      <button className="btn block" style={{ marginTop: 16 }} disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
    </form>
  );
}

export function RegisterForm({ parish }) {
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '' });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function submit(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    try { await api('/api/auth/register', { body: { ...f, parish } }); window.location.href = '/app'; }
    catch (e) { setErr(e.message); setBusy(false); }
  }
  return (
    <form onSubmit={submit}>
      <label>Full name</label><input value={f.name} onChange={set('name')} required />
      <label>Phone number</label><input type="tel" value={f.phone} onChange={set('phone')} placeholder="0803 000 0000" />
      <label>Email (optional if you give a phone number)</label><input type="email" value={f.email} onChange={set('email')} />
      <label>Password</label><input type="password" value={f.password} onChange={set('password')} minLength={6} required autoComplete="new-password" />
      {err && <div className="err">{err}</div>}
      <button className="btn block" style={{ marginTop: 16 }} disabled={busy}>{busy ? 'Creating account…' : 'Join parish'}</button>
    </form>
  );
}
