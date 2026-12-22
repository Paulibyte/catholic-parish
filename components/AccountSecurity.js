'use client';
import { useState } from 'react';
import Link from 'next/link';
import { api } from './api';

export default function AccountSecurity() {
  const [del, setDel] = useState(false);
  const [pw, setPw] = useState(''); const [word, setWord] = useState('');
  const [msg, setMsg] = useState(''); const [err, setErr] = useState('');
  async function everywhere() {
    if (!confirm('Sign out of every other phone and browser? This phone stays signed in.')) return;
    try { await api('/api/me/signout-all', { body: {} }); setMsg('Signed out everywhere else.'); } catch (e) { setErr(e.message); }
  }
  async function remove(e) {
    e.preventDefault(); setErr('');
    try { await api('/api/me/delete', { body: { password: pw, confirm: word } }); window.location.href = '/'; } catch (e) { setErr(e.message); }
  }
  return (
    <div className="card" style={{ marginTop: 16 }}>
      <h3 style={{ marginTop: 0 }}>Account &amp; security</h3>
      {msg && <div className="okmsg">{msg}</div>}
      <div className="row-actions" style={{ marginTop: 0 }}>
        <Link className="btn ghost sm" href="/app/me/password">Change password</Link>
        <button className="btn ghost sm" onClick={everywhere}>Sign out other devices</button>
      </div>
      {!del ? <p className="small" style={{ marginBottom: 0 }}><button className="btn ghost sm" style={{ color: '#a33' }} onClick={() => setDel(true)}>Delete my account</button></p> : (
        <form onSubmit={remove} style={{ marginTop: 12, borderTop: '1px solid var(--line)', paddingTop: 10 }}>
          <p className="small">This removes your name, phone, email, preferences, chats and prayer requests, and signs you out everywhere. It cannot be undone. Records of payments you made are kept by the parish as financial records.</p>
          <label>Your password</label><input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" />
          <label>Type DELETE to confirm</label><input value={word} onChange={(e) => setWord(e.target.value)} />
          {err && <div className="err">{err}</div>}
          <div className="row-actions"><button className="btn danger">Delete my account</button><button type="button" className="btn ghost" onClick={() => setDel(false)}>Cancel</button></div>
        </form>
      )}
      {err && !del && <div className="err">{err}</div>}
    </div>
  );
}
