'use client';
import { useState } from 'react';
import { api } from '../api';

export default function ReflectionEditor({ initial }) {
  const [r, setR] = useState(initial);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const set = (k) => (e) => setR({ ...r, [k]: e.target.value });
  async function upload(file) {
    if (!file) return;
    setBusy(true); setErr('');
    const f = new FormData(); f.append('kind', 'audio'); f.append('file', file);
    try { const x = await api('/api/admin/upload', { form: f }); setR({ ...r, audio_path: x.path, audio_url: x.url }); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }
  async function save(status) {
    setBusy(true); setErr('');
    try { await api('/api/admin/reflections', { body: { ...r, status } }); location.href = '/admin/reflections'; } catch (e) { setErr(e.message); setBusy(false); }
  }
  async function remove() {
    if (!confirm('Delete this reflection?')) return;
    await api(`/api/admin/reflections?id=${r.id}`, { method: 'DELETE' }); location.href = '/admin/reflections';
  }
  return (
    <div>
      <h1>{r.id ? 'Edit reflection' : 'New reflection'}</h1>
      <div className="card">
        <label>Day</label><input type="date" value={r.day} onChange={set('day')} />
        <label>Title</label><input value={r.title} onChange={set('title')} placeholder="e.g. Saying yes to God" />
        <label>Scripture (optional)</label><input value={r.scripture} onChange={set('scripture')} placeholder="e.g. Matthew 21:28-32" />
        <label>Reflection</label>
        <textarea value={r.body} onChange={set('body')} style={{ minHeight: 260, fontFamily: 'var(--serif)', fontSize: '1.05rem' }} placeholder="Leave a blank line between paragraphs." />
        <label>Written by</label><input value={r.author_name} onChange={set('author_name')} />
      </div>
      <div className="card">
        <h3>Your voice (optional)</h3>
        <p className="small muted">Record yourself reading the reflection on your phone and upload it. Members will hear your voice instead of the app voice.</p>
        {r.audio_url && <audio controls src={r.audio_url} style={{ width: '100%', marginBottom: 8 }} />}
        <input type="file" accept="audio/*" onChange={(e) => upload(e.target.files[0])} disabled={busy} />
        {r.audio_path && <button className="btn danger sm" style={{ marginTop: 8 }} onClick={() => setR({ ...r, audio_path: null, audio_url: null })}>Remove recording</button>}
      </div>
      {err && <div className="err">{err}</div>}
      <div className="row-actions">
        <button className="btn" disabled={busy} onClick={() => save('published')}>{busy ? 'Saving…' : 'Publish'}</button>
        <button className="btn ghost" disabled={busy} onClick={() => save('draft')}>Save as draft</button>
        {r.id && <button className="btn danger" disabled={busy} onClick={remove}>Delete</button>}
      </div>
    </div>
  );
}
