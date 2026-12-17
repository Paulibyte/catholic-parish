'use client';
import { useState } from 'react';
import { api } from '../api';

const fmt = (n) => `\u20A6${Number(n || 0).toLocaleString()}`;
const blank = { name: '', description: '', price: '', stock: '', variants: '', photos: [], photoUrls: [], category_id: '', featured: false, active: true, sort_order: 100 };

export default function ProductEditor({ products: p0, cats, editId }) {
  const [products, setProducts] = useState(p0);
  const [p, setP] = useState(editId ? p0.find((x) => x.id === editId) || null : null);
  const [filter, setFilter] = useState('');
  const [err, setErr] = useState(''); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);

  async function upload(files) {
    setErr(''); setBusy(true);
    try {
      const add = [];
      for (const f of [...files].slice(0, 6 - p.photos.length)) {
        const form = new FormData(); form.append('kind', 'product-photo'); form.append('file', f);
        add.push(await api('/api/admin/upload', { form }));
      }
      setP((x) => ({ ...x, photos: [...x.photos, ...add.map((a) => a.path)], photoUrls: [...x.photoUrls, ...add.map((a) => a.url)] }));
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }
  const dropPhoto = (i) => setP({ ...p, photos: p.photos.filter((_, j) => j !== i), photoUrls: p.photoUrls.filter((_, j) => j !== i) });
  async function save(e) {
    e.preventDefault(); setErr('');
    try {
      const r = await api('/api/admin/shop/products', { body: { ...p, category_id: p.category_id ? Number(p.category_id) : null } });
      const row = { ...p, id: p.id || r.id, sold: p.sold || 0 };
      setProducts(p.id ? products.map((x) => (x.id === p.id ? row : x)) : [row, ...products]);
      setP(null); setMsg('Saved.'); setTimeout(() => setMsg(''), 2000);
    } catch (e) { setErr(e.message); }
  }
  const quickStock = async (x, delta) => {
    const stock = Math.max(0, Number(x.stock || 0) + delta);
    try { await api('/api/admin/shop/products', { body: { ...x, stock } }); setProducts(products.map((y) => (y.id === x.id ? { ...y, stock } : y))); } catch (e) { setErr(e.message); }
  };
  const shown = products.filter((x) => !filter || x.name.toLowerCase().includes(filter.toLowerCase()));

  if (p) return (
    <form className="card" onSubmit={save}>
      <h2 style={{ marginTop: 0 }}>{p.id ? `Edit ${p.name}` : 'New item'}</h2>
      <label>Name</label><input value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} placeholder="e.g. Christian Community Bible (Catholic Pastoral Edition)" />
      <div className="grid2">
        <div><label>Price (&#8358;)</label><input type="number" min="0" value={p.price} onChange={(e) => setP({ ...p, price: e.target.value })} /></div>
        <div><label>In stock</label><input type="number" min="0" value={p.stock} onChange={(e) => setP({ ...p, stock: e.target.value })} placeholder="Blank = don't count" /></div>
        <div><label>Category</label><select value={p.category_id} onChange={(e) => setP({ ...p, category_id: e.target.value })}><option value="">None</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}</select></div>
        <div><label>Options (comma-separated)</label><input value={p.variants} onChange={(e) => setP({ ...p, variants: e.target.value })} placeholder="e.g. Small, Medium, Large" /></div>
      </div>
      <label>Description</label><textarea rows={4} value={p.description} onChange={(e) => setP({ ...p, description: e.target.value })} placeholder={"Size, material, edition, what is included\u2026"} />
      <label>Photos (up to 6; the first is the main photo)</label>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '6px 0' }}>
        {p.photoUrls.map((u, i) => <div key={u} style={{ position: 'relative' }}><img src={u} alt="" style={{ width: 84, height: 84, objectFit: 'cover', borderRadius: 10, border: i === 0 ? '3px solid var(--brand)' : '1px solid var(--line)' }} /><button type="button" onClick={() => dropPhoto(i)} className="btn ghost sm" style={{ position: 'absolute', top: 2, right: 2, padding: '0 6px' }}>{'\u2715'}</button></div>)}
      </div>
      {p.photos.length < 6 && <input type="file" accept="image/*" multiple onChange={(e) => upload(e.target.files)} />}
      {busy && <p className="small muted">Uploading&hellip;</p>}
      <label className="check"><input type="checkbox" checked={p.featured} onChange={(e) => setP({ ...p, featured: e.target.checked })} /> Show first in the shop</label>
      <label className="check"><input type="checkbox" checked={p.active} onChange={(e) => setP({ ...p, active: e.target.checked })} /> On sale</label>
      {err && <div className="err">{err}</div>}
      <div className="row-actions"><button className="btn" disabled={busy}>Save item</button><button type="button" className="btn ghost" onClick={() => setP(null)}>Cancel</button></div>
    </form>
  );

  return (
    <>
      {msg && <div className="okmsg">{msg}</div>}
      {err && <div className="err">{err}</div>}
      <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Find an item" style={{ flex: 1 }} />
        <button className="btn" onClick={() => setP({ ...blank })}>+ Add item</button>
      </div>
      {shown.length ? <div className="card" style={{ padding: 8, overflowX: 'auto' }}>
        <table className="tbl"><thead><tr><th /><th>Item</th><th>Price</th><th>In stock</th><th>Sold</th><th /></tr></thead><tbody>
          {shown.map((x) => (
            <tr key={x.id} style={x.active ? null : { opacity: 0.5 }}>
              <td>{x.photoUrls[0] ? <img src={x.photoUrls[0]} alt="" style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 8 }} /> : null}</td>
              <td><b>{x.name}</b>{!x.active && <span className="badge gray" style={{ marginLeft: 6 }}>Hidden</span>}{x.variants && <div className="small muted">{x.variants}</div>}</td>
              <td>{fmt(x.price)}</td>
              <td style={{ whiteSpace: 'nowrap' }}>{x.stock === '' || x.stock == null ? <span className="small muted">not counted</span> : <>
                <button className="btn ghost sm" style={{ padding: '0 8px' }} onClick={() => quickStock(x, -1)}>&minus;</button>
                <b style={{ margin: '0 6px', color: Number(x.stock) <= 3 ? '#c0392b' : undefined }}>{x.stock}</b>
                <button className="btn ghost sm" style={{ padding: '0 8px' }} onClick={() => quickStock(x, 1)}>+</button></>}</td>
              <td className="small">{x.sold}</td>
              <td><button className="btn ghost sm" onClick={() => setP(x)}>Edit</button></td>
            </tr>
          ))}
        </tbody></table>
      </div> : <p className="muted">No items yet. Add the Bibles, missals, rosaries and other items the parish sells.</p>}
    </>
  );
}
