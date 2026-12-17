'use client';
import { useState } from 'react';
import { api } from '../api';

export default function ShopSettings({ settings, cats: c0, accounts }) {
  const [s, setS] = useState(settings);
  const [cats, setCats] = useState(c0); const [cat, setCat] = useState(null);
  const [msg, setMsg] = useState(''); const [err, setErr] = useState('');
  const flash = (m) => { setErr(''); setMsg(m); setTimeout(() => setMsg(''), 2000); };
  const save = async (e) => { e.preventDefault(); try { await api('/api/admin/shop/settings', { method: 'PUT', body: s }); flash('Settings saved.'); } catch (e) { setErr(e.message); } };
  const saveCat = async (e) => {
    e.preventDefault();
    try { const r = await api('/api/admin/shop/categories', { body: cat }); const row = { ...cat, id: cat.id || r.id, n: cat.n || 0 }; setCats(cat.id ? cats.map((x) => (x.id === cat.id ? row : x)) : [...cats, row]); setCat(null); flash('Saved.'); }
    catch (e) { setErr(e.message); }
  };
  const delCat = async (c) => { if (!confirm(`Delete the category ${c.name}? Its items stay in the shop without a category.`)) return; await api(`/api/admin/shop/categories?id=${c.id}`, { method: 'DELETE' }); setCats(cats.filter((x) => x.id !== c.id)); };
  return (
    <>
      {msg && <div className="okmsg">{msg}</div>}
      {err && <div className="err">{err}</div>}
      <form className="card" onSubmit={save}>
        <h2 style={{ marginTop: 0 }}>Shop settings</h2>
        <label className="check"><input type="checkbox" checked={s.on} onChange={(e) => setS({ ...s, on: e.target.checked })} /> Shop is open</label>
        <label className="check"><input type="checkbox" checked={s.pay_at_office} onChange={(e) => setS({ ...s, pay_at_office: e.target.checked })} /> Members may order now and pay when they collect</label>
        <label>Pickup note</label><input value={s.pickup_note} onChange={(e) => setS({ ...s, pickup_note: e.target.value })} />
        <label className="check" style={{ marginTop: 12 }}><input type="checkbox" checked={s.delivery_on} onChange={(e) => setS({ ...s, delivery_on: e.target.checked })} /> Offer delivery</label>
        {s.delivery_on && <div className="grid2">
          <div><label>Delivery fee (&#8358;)</label><input type="number" min="0" value={s.delivery_fee} onChange={(e) => setS({ ...s, delivery_fee: e.target.value })} /></div>
          <div><label>Delivery note</label><input value={s.delivery_note} onChange={(e) => setS({ ...s, delivery_note: e.target.value })} /></div>
        </div>}
        <div className="grid2">
          <div><label>Cancel unpaid orders after (hours)</label><input type="number" min="1" max="168" value={s.unpaid_hours} onChange={(e) => setS({ ...s, unpaid_hours: e.target.value })} /></div>
          <div><label>Shop payments go into</label><select value={s.account_id} onChange={(e) => setS({ ...s, account_id: e.target.value })}><option value="">Main account</option>{accounts.map((a) => <option key={a.id} value={a.id}>{a.bank_name} {a.account_number}</option>)}</select></div>
        </div>
        <p className="small muted">Online payments use the parish Paystack account set under Giving &rarr; Setup.</p>
        <button className="btn">Save settings</button>
      </form>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Categories</h2>
        <div className="list">{cats.map((c) => (
          <div className="row" key={c.id}><span style={{ fontSize: 20 }}>{c.icon}</span><div className="grow"><b>{c.name}</b> <span className="small muted">{c.n} item{c.n === 1 ? '' : 's'}</span></div>
            <button className="btn ghost sm" onClick={() => setCat(c)}>Edit</button><button className="btn ghost sm" onClick={() => delCat(c)}>{'\u2715'}</button></div>
        ))}</div>
        {cat ? <form onSubmit={saveCat} className="grid2" style={{ gridTemplateColumns: '70px 1fr 90px' }}>
          <div><label>Icon</label><input value={cat.icon || ''} maxLength={4} onChange={(e) => setCat({ ...cat, icon: e.target.value })} /></div>
          <div><label>Name</label><input value={cat.name} onChange={(e) => setCat({ ...cat, name: e.target.value })} /></div>
          <div><label>Order</label><input type="number" value={cat.sort_order} onChange={(e) => setCat({ ...cat, sort_order: Number(e.target.value) })} /></div>
          <div className="row-actions" style={{ gridColumn: '1 / -1' }}><button className="btn sm">Save</button><button type="button" className="btn ghost sm" onClick={() => setCat(null)}>Cancel</button></div>
        </form> : <button className="btn ghost" onClick={() => setCat({ name: '', icon: '', sort_order: 100 })}>+ Add a category</button>}
      </div>
    </>
  );
}
