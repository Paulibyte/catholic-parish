'use client';
import { useState } from 'react';
import { api } from '../api';

export default function ReadingsEditor({ date, initial, custom }) {
  const [s, setS] = useState(initial);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [ok, setOk] = useState('');
  const setItem = (i, patch) => setS({ ...s, items: s.items.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
  async function save() {
    setBusy(true); setErr(''); setOk('');
    try { await api('/api/admin/readings', { method: 'PUT', body: { day: date, ...s } }); setOk('Saved. Members now see these readings for this day.'); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }
  async function reset() {
    if (!confirm('Go back to the lectionary readings for this day?')) return;
    await api(`/api/admin/readings?day=${date}`, { method: 'DELETE' }); location.reload();
  }
  return (
    <div>
      {s.items.map((it, i) => (
        <div className="card" key={i} style={{ padding: 12 }}>
          <div style={{ display: 'flex', gap: 6 }}>
            <input value={it.label} onChange={(e) => setItem(i, { label: e.target.value })} style={{ flex: 1 }} placeholder="First Reading" />
            <button className="btn danger sm" onClick={() => setS({ ...s, items: s.items.filter((_, j) => j !== i) })}>&times;</button>
          </div>
          <input value={it.ref} onChange={(e) => setItem(i, { ref: e.target.value })} placeholder="e.g. Luke 1:26-38" style={{ marginTop: 6 }} />
          <textarea value={it.text || ''} onChange={(e) => setItem(i, { text: e.target.value })} placeholder="Optional: paste the text. Leave empty to use the app's Bible text for the reference." style={{ marginTop: 6 }} />
        </div>
      ))}
      <button className="chip" onClick={() => setS({ ...s, items: [...s.items, { label: 'Reading', ref: '', text: '' }] })}>+ Add reading</button>
      <label>Note for members (optional)</label>
      <input value={s.note} onChange={(e) => setS({ ...s, note: e.target.value })} placeholder="e.g. Readings for the Solemnity of Our Lady, Queen of Nigeria" />
      {err && <div className="err">{err}</div>}{ok && <div className="okmsg">{ok}</div>}
      <div className="row-actions">
        <button className="btn" onClick={save} disabled={busy}>Save readings for this day</button>
        {custom && <button className="btn ghost" onClick={reset}>Use lectionary readings</button>}
      </div>
    </div>
  );
}
