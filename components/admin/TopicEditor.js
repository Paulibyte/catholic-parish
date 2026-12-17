'use client';
import { useState } from 'react';
import { api } from '../api';

export default function TopicEditor({ topics: t0, staff }) {
  const [topics, setTopics] = useState(t0);
  const [t, setT] = useState(null);
  const [err, setErr] = useState(''); const [msg, setMsg] = useState('');
  const names = (ids) => ids.map((id) => staff.find((s) => s.id === id)?.name).filter(Boolean).join(', ');
  async function save(e) {
    e.preventDefault(); setErr('');
    try {
      const r = await api('/api/admin/chat/topics', { body: t });
      const row = { ...t, id: t.id || r.id, open: t.open || 0 };
      setTopics((t.id ? topics.map((x) => (x.id === t.id ? row : x)) : [...topics, row]).sort((a, b) => a.sort_order - b.sort_order));
      setT(null); setMsg('Topic saved.'); setTimeout(() => setMsg(''), 2000);
    } catch (e) { setErr(e.message); }
  }
  const toggle = (id) => setT({ ...t, handlers: t.handlers.includes(id) ? t.handlers.filter((x) => x !== id) : [...t.handlers, id] });
  return (
    <>
      {msg && <div className="okmsg">{msg}</div>}
      <div className="list">
        {topics.map((x) => (
          <div className="row" key={x.id}>
            <span style={{ fontSize: 22, width: 28, textAlign: 'center' }}>{x.icon || '\u{1F4AC}'}</span>
            <div className="grow"><b>{x.name}</b> {!x.active && <span className="badge gray">Hidden</span>} {x.open > 0 && <span className="badge">{x.open} open</span>}
              <div className="small muted">{x.handlers.length ? `Answered by ${names(x.handlers)}` : 'No one answers this topic, so members cannot see it'}</div></div>
            <button className="btn ghost sm" onClick={() => setT({ ...x })}>Edit</button>
          </div>
        ))}
      </div>
      {t ? (
        <form className="card" onSubmit={save}>
          <h3 style={{ marginTop: 0 }}>{t.id ? `Edit ${t.name}` : 'New topic'}</h3>
          <div className="grid2" style={{ gridTemplateColumns: '80px 1fr' }}>
            <div><label>Icon</label><input value={t.icon} maxLength={4} onChange={(e) => setT({ ...t, icon: e.target.value })} /></div>
            <div><label>Name</label><input value={t.name} onChange={(e) => setT({ ...t, name: e.target.value })} placeholder="e.g. Youth & vocations" /></div>
          </div>
          <label>Short description</label><input value={t.description} onChange={(e) => setT({ ...t, description: e.target.value })} />
          <label>Automatic first reply (optional)</label><textarea rows={2} value={t.welcome} onChange={(e) => setT({ ...t, welcome: e.target.value })} placeholder="e.g. Thank you. Father will reply within 24 hours." />
          <label>Who answers this topic</label>
          {staff.length ? staff.map((s) => <label key={s.id} className="check"><input type="checkbox" checked={t.handlers.includes(s.id)} onChange={() => toggle(s.id)} /> {s.name} <span className="small muted">({s.role})</span></label>)
            : <p className="small muted">Give someone the Priest or Catechist role under Members first.</p>}
          <label className="check" style={{ marginTop: 10 }}><input type="checkbox" checked={t.active} onChange={(e) => setT({ ...t, active: e.target.checked })} /> Members can start conversations on this topic</label>
          <label>Order</label><input type="number" value={t.sort_order} onChange={(e) => setT({ ...t, sort_order: Number(e.target.value) })} />
          {err && <div className="err">{err}</div>}
          <div className="row-actions"><button className="btn">Save topic</button><button type="button" className="btn ghost" onClick={() => setT(null)}>Cancel</button></div>
        </form>
      ) : <button className="btn ghost" style={{ marginTop: 10 }} onClick={() => setT({ name: '', description: '', icon: '\u{1F4AC}', welcome: '', active: true, sort_order: 100, handlers: [] })}>+ Add a topic</button>}
    </>
  );
}
