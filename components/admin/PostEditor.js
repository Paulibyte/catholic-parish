'use client';
import { useState } from 'react';
import { api } from '../api';

const KINDS = [['announcement', 'Announcement'], ['news', 'News'], ['bulletin', 'Bulletin'], ['event', 'Event']];

export default function PostEditor({ initial }) {
  const [p, setP] = useState(initial);
  const [busy, setBusy] = useState(''); const [err, setErr] = useState('');
  const set = (k) => (e) => setP({ ...p, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function upload(kind, files) {
    setErr('');
    for (const file of files) {
      setBusy(`Uploading ${file.name}…`);
      const f = new FormData(); f.append('kind', kind); f.append('file', file);
      try {
        const r = await api('/api/admin/upload', { form: f });
        setP((cur) => kind === 'pdf' ? { ...cur, pdf_path: r.path, pdf_url: r.url } : { ...cur, images: [...cur.images, { path: r.path, url: r.url }] });
      } catch (e) { setErr(e.message); }
    }
    setBusy('');
  }
  async function save(status) {
    setErr(''); setBusy('Saving…');
    try {
      await api('/api/admin/posts', { body: { ...p, status, images: p.images.map((x) => x.path) } });
      location.href = '/admin/news';
    } catch (e) { setErr(e.message); setBusy(''); }
  }
  async function remove() {
    if (!confirm('Delete this post?')) return;
    await api(`/api/admin/posts?id=${p.id}`, { method: 'DELETE' }); location.href = '/admin/news';
  }
  const later = p.publish_at && new Date(`${p.publish_at}:00+01:00`) > new Date();

  return (
    <div>
      <h1>{p.id ? 'Edit post' : 'New post'}</h1>
      <div className="card">
        <label>Type</label>
        <div className="chips">{KINDS.map(([k, l]) => <button key={k} className={`chip ${p.kind === k ? 'on' : ''}`} onClick={() => setP({ ...p, kind: k })}>{l}</button>)}</div>
        <label>Title</label><input value={p.title} onChange={set('title')} placeholder="e.g. Christmas Mass times" />
        <label>Message</label>
        <textarea value={p.body} onChange={set('body')} style={{ minHeight: 180 }} placeholder="Leave a blank line between paragraphs. Links (https://...) become clickable." />
        <label className="check"><input type="checkbox" checked={p.pinned} onChange={set('pinned')} /> Pin to the top</label>
      </div>
      <div className="card">
        <h3>Pictures or flyers</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 8 }}>
          {p.images.map((img, i) => (
            <div key={img.path} style={{ position: 'relative' }}>
              <img src={img.url} alt="" style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', borderRadius: 8 }} />
              <button className="btn danger sm" style={{ position: 'absolute', top: 4, right: 4, padding: '2px 8px' }} onClick={() => setP({ ...p, images: p.images.filter((_, j) => j !== i) })}>&times;</button>
            </div>
          ))}
        </div>
        <input type="file" accept="image/*" multiple onChange={(e) => upload('post-image', [...e.target.files])} />
        <h3 style={{ marginTop: 14 }}>PDF (e.g. the weekly bulletin)</h3>
        {p.pdf_url && <p className="small"><a href={p.pdf_url} target="_blank" rel="noreferrer">Current PDF</a> <button className="btn danger sm" onClick={() => setP({ ...p, pdf_path: null, pdf_url: null })}>Remove</button></p>}
        <input type="file" accept="application/pdf" onChange={(e) => e.target.files[0] && upload('pdf', [e.target.files[0]])} />
      </div>
      <div className="card">
        <h3>When</h3>
        <label>Publish at (leave empty for now)</label><input type="datetime-local" value={p.publish_at} onChange={set('publish_at')} />
        <label>Remove after (optional)</label><input type="datetime-local" value={p.expires_at} onChange={set('expires_at')} />
        <label className="check"><input type="checkbox" checked={p.notify} onChange={set('notify')} /> Notify members when it goes live</label>
        {p.notified && <p className="small muted">Members were already notified about this post.</p>}
        <label>Posted by</label><input value={p.author_name} onChange={set('author_name')} />
      </div>
      {err && <div className="err">{err}</div>}{busy && <p className="small">{busy}</p>}
      <div className="row-actions">
        <button className="btn" disabled={!!busy} onClick={() => save('published')}>{later ? 'Schedule' : 'Publish'}</button>
        <button className="btn ghost" disabled={!!busy} onClick={() => save('draft')}>Save as draft</button>
        {p.id && <button className="btn danger" disabled={!!busy} onClick={remove}>Delete</button>}
      </div>
    </div>
  );
}
