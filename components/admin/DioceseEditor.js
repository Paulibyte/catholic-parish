'use client';
import { useState } from 'react';
import { api } from '../api';

const TITLES = ['Archbishop', 'Metropolitan Archbishop', 'Bishop', 'Auxiliary Bishop', 'Coadjutor Bishop', 'Archbishop Emeritus', 'Bishop Emeritus', 'Vicar General', 'Chancellor', 'Episcopal Vicar', 'Diocesan Secretary'];
const blank = { title: 'Bishop', name: '', bio: '', photo_path: null, photo_url: null, sort_order: 100, is_active: true };

async function uploadImage(file) {
  const form = new FormData(); form.append('file', file);
  return api('/api/super/upload', { form });
}

export default function DioceseEditor({ diocese, leaders }) {
  const [d, setD] = useState(diocese);
  const [edit, setEdit] = useState(null);
  const [msg, setMsg] = useState(''); const [err, setErr] = useState('');
  const flash = (m) => { setErr(''); setMsg(m); setTimeout(() => setMsg(''), 2500); };
  const F = [['name', 'Diocese name', 'Catholic Archdiocese of Owerri'], ['cathedral', 'Cathedral', ''], ['address', 'Diocesan secretariat address', ''], ['website', 'Website', ''], ['motto', 'Motto', '']];

  async function saveDiocese(e) {
    e.preventDefault();
    try { await api('/api/super/settings', { method: 'PUT', body: { section: 'diocese', ...d } }); flash('Diocese saved.'); } catch (e) { setErr(e.message); }
  }
  async function logo(file) {
    if (!file) return;
    try { const r = await uploadImage(file); setD({ ...d, logo_path: r.path, logo_url: r.url }); await api('/api/super/settings', { method: 'PUT', body: { section: 'diocese', ...d, logo_path: r.path } }); flash('Logo saved.'); }
    catch (e) { setErr(e.message); }
  }
  async function photo(file) {
    if (!file) return;
    try { const r = await uploadImage(file); setEdit({ ...edit, photo_path: r.path, photo_url: r.url }); } catch (e) { setErr(e.message); }
  }
  async function saveLeader(e) {
    e.preventDefault();
    try { await api('/api/super/leaders', { body: edit }); location.reload(); } catch (e) { setErr(e.message); }
  }
  async function remove(l) {
    if (!confirm(`Remove ${l.name}?`)) return;
    await api(`/api/super/leaders?id=${l.id}`, { method: 'DELETE' }); location.reload();
  }

  return (
    <>
      <form className="card" onSubmit={saveDiocese}>
        <h2>Diocese</h2>
        <p className="small muted">The app serves one diocese at a time. This profile and its leaders show to members of every parish.</p>
        {F.map(([k, l, ph]) => (<div key={k}><label>{l}</label><input value={d[k] || ''} placeholder={ph} onChange={(e) => setD({ ...d, [k]: e.target.value })} required={k === 'name'} /></div>))}
        <label>About the diocese</label>
        <textarea value={d.about || ''} onChange={(e) => setD({ ...d, about: e.target.value })} />
        <label>Diocese logo / coat of arms</label>
        {d.logo_url && <img src={d.logo_url} alt="" style={{ width: 80, height: 80, objectFit: 'contain', display: 'block', marginBottom: 6 }} />}
        <input type="file" accept="image/*" onChange={(e) => logo(e.target.files[0])} />
        <button className="btn" style={{ marginTop: 14 }}>Save diocese</button>
      </form>

      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center' }}><h2 style={{ flex: 1 }}>Leaders</h2>
          <button className="btn sm" onClick={() => setEdit({ ...blank, sort_order: (leaders.length + 1) * 10 })}>+ Add leader</button></div>
        <div className="list" style={{ marginTop: 10 }}>
          {leaders.map((l) => (
            <div className="row" key={l.id}>
              {l.photo_url ? <img src={l.photo_url} alt="" style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover', objectPosition: 'top' }} /> : <span style={{ width: 44 }}>{'✝'}</span>}
              <div className="grow"><b>{l.name}</b><div className="muted small">{l.title}{!l.is_active && ' · hidden'}</div></div>
              <button className="btn ghost sm" onClick={() => setEdit(l)}>Edit</button>
              <button className="btn danger sm" onClick={() => remove(l)}>&times;</button>
            </div>
          ))}
          {!leaders.length && <div className="row muted">No leaders yet. Add the Archbishop or Bishop first.</div>}
        </div>
      </div>

      {edit && (
        <form className="card" onSubmit={saveLeader} style={{ borderColor: 'var(--brand)' }}>
          <h2>{edit.id ? `Edit ${edit.name}` : 'New leader'}</h2>
          <label>Title</label>
          <input list="titles" value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} required />
          <datalist id="titles">{TITLES.map((t) => <option key={t} value={t} />)}</datalist>
          <label>Full name and style</label>
          <input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="Most Rev. ..." required />
          <label>Photo</label>
          {edit.photo_url && <img src={edit.photo_url} alt="" style={{ width: 90, height: 90, borderRadius: '50%', objectFit: 'cover', objectPosition: 'top', display: 'block', marginBottom: 6 }} />}
          <input type="file" accept="image/*" onChange={(e) => photo(e.target.files[0])} />
          <label>Profile</label>
          <textarea value={edit.bio || ''} onChange={(e) => setEdit({ ...edit, bio: e.target.value })} placeholder="Ordination, appointment, episcopal motto..." style={{ minHeight: 130 }} />
          <label>Order (lower shows first)</label>
          <input type="number" value={edit.sort_order} onChange={(e) => setEdit({ ...edit, sort_order: Number(e.target.value) })} />
          <label className="check"><input type="checkbox" checked={edit.is_active} onChange={(e) => setEdit({ ...edit, is_active: e.target.checked })} /> Show in the app</label>
          <div className="row-actions"><button className="btn">Save leader</button><button type="button" className="btn ghost" onClick={() => setEdit(null)}>Cancel</button></div>
        </form>
      )}
      {msg && <div className="okmsg">{msg}</div>}{err && <div className="err">{err}</div>}
    </>
  );
}
