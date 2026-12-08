'use client';
import { useState } from 'react';
import { api } from '../api';

const FIELDS = [['name', 'Parish name'], ['diocese', 'Diocese'], ['address', 'Address'], ['phone', 'Parish office phone'], ['email', 'Parish email'], ['motto', 'Motto or welcome line']];

export default function ParishSettings({ parish, voices, ttsOn }) {
  const [f, setF] = useState(parish);
  const [msg, setMsg] = useState(''); const [err, setErr] = useState('');
  const [songTitle, setSongTitle] = useState(parish.prayer_song_title || '');
  const flash = (m) => { setErr(''); setMsg(m); setTimeout(() => setMsg(''), 2500); };

  async function saveDetails(e) {
    e.preventDefault();
    try {
      const body = Object.fromEntries([...FIELDS.map(([k]) => k), 'primary_color', 'accent_color', 'default_voice', 'join_requires_approval'].map((k) => [k, f[k]]));
      await api('/api/admin/parish', { method: 'PUT', body }); flash('Parish details saved.'); setTimeout(() => location.reload(), 600);
    } catch (e) { setErr(e.message); }
  }
  async function upload(kind, file) {
    if (!file) return;
    const form = new FormData(); form.append('kind', kind); form.append('file', file);
    if (kind === 'song') form.append('title', songTitle);
    try { await api('/api/admin/upload', { form }); flash(kind === 'song' ? 'Prayer song updated.' : 'Picture updated.'); setTimeout(() => location.reload(), 600); }
    catch (e) { setErr(e.message); }
  }
  async function clear(field) { await api('/api/admin/parish', { method: 'PUT', body: { [field]: null } }); location.reload(); }

  return (
    <>
      <form className="card" onSubmit={saveDetails}>
        <h2>Parish details</h2>
        {FIELDS.map(([k, l]) => (<div key={k}><label>{l}</label><input value={f[k] || ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} required={k === 'name'} /></div>))}
        <div className="grid2">
          <div><label>Main colour</label><input type="color" value={f.primary_color} onChange={(e) => setF({ ...f, primary_color: e.target.value })} /></div>
          <div><label>Accent colour</label><input type="color" value={f.accent_color} onChange={(e) => setF({ ...f, accent_color: e.target.value })} /></div>
        </div>
        <label>Default voice for members</label>
        <select value={f.default_voice} onChange={(e) => setF({ ...f, default_voice: e.target.value })}>
          {voices.map((v) => <option key={v.id} value={v.id}>{v.label} &mdash; {v.desc}</option>)}
        </select>
        {!ttsOn && <p className="small muted" style={{ marginTop: 6 }}>Natural voices are off on this server until an Azure Speech key is added; members hear the phone&rsquo;s voice meanwhile.</p>}
        <label className="check"><input type="checkbox" checked={f.join_requires_approval} onChange={(e) => setF({ ...f, join_requires_approval: e.target.checked })} /> New members need approval by the parish office</label>
        <button className="btn" style={{ marginTop: 10 }}>Save details</button>
        <p className="small muted" style={{ marginTop: 10 }}>Members join at: <b>/p/{parish.slug}</b></p>
      </form>

      <div className="card">
        <h2>Logo</h2>
        {parish.logo_url && <img src={parish.logo_url} alt="Parish logo" style={{ width: 90, height: 90, borderRadius: '50%', objectFit: 'cover', display: 'block', marginBottom: 10 }} />}
        <input type="file" accept="image/*" onChange={(e) => upload('logo', e.target.files[0])} />
        {parish.logo_url && <button className="btn danger sm" style={{ marginTop: 10 }} onClick={() => clear('logo_path')}>Remove logo</button>}
      </div>

      <div className="card">
        <h2>Home page picture</h2>
        <p className="small muted">Shown at the top of the members&rsquo; home page. A square or portrait image of at least 800 &times; 800 pixels looks best.</p>
        <img src={parish.hero_url || '/images/holy-family.png'} alt="" style={{ width: '100%', maxWidth: 260, borderRadius: 12, display: 'block', marginBottom: 10 }} />
        <input type="file" accept="image/*" onChange={(e) => upload('hero', e.target.files[0])} />
        {parish.hero_url && <button className="btn danger sm" style={{ marginTop: 10 }} onClick={() => clear('hero_image_path')}>Use the default Holy Family picture</button>}
      </div>

      <div className="card">
        <h2>Prayer song</h2>
        <p className="small muted">A Catholic hymn that plays before prayers in listening mode, and with members&rsquo; prayer alarms on the Android app. Keep it short (under 1 minute works best). MP3 or M4A, up to 15 MB.</p>
        {parish.song_url && (<div style={{ marginBottom: 12 }}><b>{parish.prayer_song_title}</b><audio controls src={parish.song_url} style={{ width: '100%', marginTop: 6 }} /></div>)}
        <label>Song title</label>
        <input value={songTitle} onChange={(e) => setSongTitle(e.target.value)} placeholder="e.g. Angelus Domini" />
        <label>Upload song</label>
        <input type="file" accept="audio/*" onChange={(e) => upload('song', e.target.files[0])} />
        {parish.song_url && <button className="btn danger sm" style={{ marginTop: 10 }} onClick={() => clear('prayer_song_path')}>Remove song</button>}
      </div>
      {msg && <div className="okmsg">{msg}</div>}{err && <div className="err">{err}</div>}
    </>
  );
}
