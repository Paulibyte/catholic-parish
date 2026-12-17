'use client';
import { useState } from 'react';
import { api } from './api';

export default function NewChatForm({ topicId }) {
  const [subject, setSubject] = useState(''); const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  async function send(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    try { const r = await api('/api/chat/start', { body: { topic_id: topicId, subject, body } }); window.location.href = `/app/chat/${r.id}`; }
    catch (e) { setErr(e.message); setBusy(false); }
  }
  return (
    <form className="card" onSubmit={send}>
      <label style={{ marginTop: 0 }}>Subject (optional)</label>
      <input value={subject} maxLength={120} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Baptism of our baby in February" />
      <label>Your message</label>
      <textarea rows={6} value={body} maxLength={4000} onChange={(e) => setBody(e.target.value)} placeholder="Write your question or what you would like to talk about." />
      <p className="small muted">You can send photos and voice notes once the conversation has started.</p>
      {err && <div className="err">{err}</div>}
      <button className="btn block" disabled={busy}>{busy ? 'Sending…' : 'Send'}</button>
    </form>
  );
}
