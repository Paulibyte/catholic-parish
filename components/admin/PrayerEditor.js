'use client';
import { useState } from 'react';
import { api } from '../api';

const TYPES = [['text', 'Prayer text'], ['heading', 'Heading'], ['rubric', 'Instruction (not read aloud)'], ['vr', 'Versicle & response'], ['q', 'Question & answer'], ['ref', 'Include another prayer'], ['interlude', 'Hymn break']];

export default function PrayerEditor({ initial, categories, library }) {
  const [p, setP] = useState(initial);
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const [lang, setLang] = useState('en');
  const field = lang === 'la' ? 'body_la' : 'body';
  const blocks = p[field] || [];
  const setBlocks = (list) => setP({ ...p, [field]: list });
  const setBlock = (i, patch) => setBlocks(blocks.map((b, j) => (j === i ? { ...b, ...patch } : b)));
  const move = (i, d) => { const b = [...blocks]; const [x] = b.splice(i, 1); b.splice(i + d, 0, x); setBlocks(b); };

  async function uploadAudio(file) {
    if (!file) return;
    const form = new FormData(); form.append('kind', 'audio'); form.append('file', file);
    try { const r = await api('/api/admin/upload', { form }); setP({ ...p, audio_path: r.path, audio_url: r.url }); } catch (e) { setErr(e.message); }
  }
  async function save(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const key = p.key || p.title;
      await api('/api/admin/prayers', { body: { ...p, key } });
      window.location.href = '/admin/prayers';
    } catch (e) { setErr(e.message); setBusy(false); }
  }

  return (
    <form onSubmit={save}>
      <h1>{p.isNew ? 'New prayer' : `Edit: ${initial.title}`}</h1>
      {!p.isNew && <p className="small muted">Saving creates this parish&rsquo;s own version. Other parishes are not affected.</p>}
      <div className="card">
        <label>Title</label><input value={p.title} onChange={(e) => setP({ ...p, title: e.target.value })} required />
        {p.isNew && (<><label>Short key (used in links)</label><input value={p.key} onChange={(e) => setP({ ...p, key: e.target.value })} placeholder="e.g. parish-prayer" /></>)}
        <label>Section</label>
        <select value={p.category} onChange={(e) => setP({ ...p, category: e.target.value })}>{categories.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}</select>
        <label>Note under the title (optional)</label><input value={p.summary} onChange={(e) => setP({ ...p, summary: e.target.value })} />
        <label>Order in list</label><input type="number" value={p.sort_order} onChange={(e) => setP({ ...p, sort_order: e.target.value })} />
        <label className="check"><input type="checkbox" checked={p.is_active} onChange={(e) => setP({ ...p, is_active: e.target.checked })} /> Show this prayer to members</label>
      </div>

      <div className="card">
        <h3>Recorded voice (optional)</h3>
        <p className="small muted">Upload the priest, catechist or choir praying this prayer. It plays instead of the AI voice.</p>
        {p.audio_url && <audio controls src={p.audio_url} style={{ width: '100%', marginBottom: 8 }} />}
        <input type="file" accept="audio/*" onChange={(e) => uploadAudio(e.target.files[0])} />
        {p.audio_path && <button type="button" className="btn danger sm" style={{ marginTop: 8 }} onClick={() => setP({ ...p, audio_path: null, audio_url: null })}>Remove recording</button>}
      </div>

      <div className="chips" style={{ margin: '8px 0 10px' }}>
        <button type="button" className={`chip ${lang === 'en' ? 'on' : ''}`} onClick={() => setLang('en')}>English text</button>
        <button type="button" className={`chip ${lang === 'la' ? 'on' : ''}`} onClick={() => setLang('la')}>Latin text {p.body_la?.length ? '\u2713' : '(optional)'}</button>
      </div>
      {lang === 'la' && !blocks.length && (
        <p className="small muted">No Latin version yet. <button type="button" className="btn ghost sm" onClick={() => setBlocks(p.body.map((b) => ({ ...b })))}>Start from the English layout</button></p>
      )}
      {blocks.map((b, i) => (
        <div className="card" key={i} style={{ padding: 12 }}>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <select value={b.t} onChange={(e) => setBlock(i, { t: e.target.value })} style={{ flex: 1 }}>{TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
            <button type="button" className="btn ghost sm" disabled={i === 0} onClick={() => move(i, -1)}>&uarr;</button>
            <button type="button" className="btn ghost sm" disabled={i === blocks.length - 1} onClick={() => move(i, 1)}>&darr;</button>
            <button type="button" className="btn danger sm" onClick={() => setBlocks(blocks.filter((_, j) => j !== i))}>&times;</button>
          </div>
          {b.t === 'interlude' ? (
            <p className="small muted" style={{ marginTop: 8 }}>{'\u266B'} The parish&rsquo;s &ldquo;between decades&rdquo; hymn plays here.</p>
          ) : b.t === 'ref' ? (
            <select value={b.key || ''} onChange={(e) => setBlock(i, { key: e.target.value })} style={{ marginTop: 8 }}>
              <option value="">Choose a prayer…</option>{library.map((l) => <option key={l.key} value={l.key}>{l.title}</option>)}
            </select>
          ) : (
            <textarea value={b.v || ''} onChange={(e) => setBlock(i, { v: e.target.value })} style={{ marginTop: 8 }}
              placeholder={b.t === 'vr' ? 'Versicle (V.)' : b.t === 'q' ? 'Question' : ''} />
          )}
          {b.t === 'vr' && <textarea value={b.r || ''} onChange={(e) => setBlock(i, { r: e.target.value })} placeholder="Response (R.)" style={{ marginTop: 6 }} />}
          {b.t === 'q' && <textarea value={b.a || ''} onChange={(e) => setBlock(i, { a: e.target.value })} placeholder="Answer" style={{ marginTop: 6 }} />}
          {(b.t === 'text' || b.t === 'ref') && (
            <label className="check small">Say it <input type="number" min="1" max="50" value={b.repeat || 1} onChange={(e) => setBlock(i, { repeat: Number(e.target.value) })} style={{ width: 70 }} /> time(s)</label>
          )}
        </div>
      ))}
      <div className="chips" style={{ marginBottom: 16 }}>
        {TYPES.map(([k, l]) => <button type="button" key={k} className="chip" onClick={() => setBlocks([...blocks, { t: k }])}>+ {l}</button>)}
      </div>
      {err && <div className="err">{err}</div>}
      <div className="row-actions"><button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save prayer'}</button><a className="btn ghost" href="/admin/prayers">Cancel</a></div>
    </form>
  );
}
