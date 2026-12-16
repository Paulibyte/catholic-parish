'use client';
import { useState } from 'react';
import { api } from './api';

export default function PrayerRequestForm() {
  const [text, setText] = useState(''); const [anon, setAnon] = useState(false);
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [done, setDone] = useState(false);
  async function send(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    try { await api('/api/book/prayer', { body: { request: text, anonymous: anon } }); setDone(true); setText(''); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }
  if (done) return <div className="card"><p className="okmsg">Your request has been received. The priest and the parish will keep you in prayer. God bless you.</p><button className="btn ghost" onClick={() => setDone(false)}>Send another</button></div>;
  return (
    <form className="card" onSubmit={send}>
      <label style={{ marginTop: 0 }}>Your prayer request</label>
      <textarea rows={5} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Please pray for my mother who is ill, and for my son's admission." />
      <label className="check"><input type="checkbox" checked={anon} onChange={(e) => setAnon(e.target.checked)} /> Don&rsquo;t mention my name if it is read out</label>
      <p className="small muted">Only the priests and those who pray for requests see it.</p>
      {err && <div className="err">{err}</div>}
      <button className="btn block" disabled={busy}>{busy ? 'Sending\u2026' : 'Send request'}</button>
    </form>
  );
}
