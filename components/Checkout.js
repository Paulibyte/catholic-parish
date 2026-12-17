'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from './api';
import { useCart } from './cart';
import PayPanel from './PayPanel';

const fmt = (n) => `\u20A6${Number(n || 0).toLocaleString()}`;

export default function Checkout({ pid, settings, pay, user }) {
  const [items, setItems] = useCart(pid);
  const [info, setInfo] = useState(null);
  const [fulfil, setFulfil] = useState('pickup');
  const [phone, setPhone] = useState(user.phone || '');
  const [address, setAddress] = useState('');
  const [orderNote, setOrderNote] = useState('');
  const [how, setHow] = useState(pay.paystack || pay.account ? 'online' : 'office');
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [done, setDone] = useState(null);

  const ids = items.map((i) => i.product_id).join(',');
  useEffect(() => {
    if (!ids) { setInfo({}); return; }
    fetch(`/api/shop/products?ids=${ids}`).then((r) => r.json()).then((rows) => setInfo(Object.fromEntries((Array.isArray(rows) ? rows : []).map((p) => [p.id, p]))));
  }, [ids]);

  if (done) return (
    <div className="card">
      <p className="okmsg">{done.office ? `Order ${done.order_no} placed. Pay and collect it at the parish office.` : done.reported ? `Order ${done.order_no} placed. We will prepare it once the transfer is confirmed.` : `Order ${done.order_no} placed.`}</p>
      <Link className="btn" href={`/app/shop/orders/${done.id}`}>View order</Link>
    </div>
  );
  if (!info) return <p className="muted">Loading your cart&hellip;</p>;
  if (!items.length) return <div className="card"><p className="muted">Your cart is empty.</p><Link className="btn" href="/app/shop">Browse the shop</Link></div>;

  const lines = items.map((i) => ({ ...i, p: info[i.product_id] }));
  const problems = lines.filter((l) => !l.p || !l.p.active || (l.p.stock !== null && l.p.stock < l.qty) || (l.p.variants.length && !l.p.variants.includes(l.variant)));
  const subtotal = lines.reduce((a, l) => a + (l.p ? l.p.price * l.qty : 0), 0);
  const delivery = fulfil === 'delivery' ? settings.delivery_fee : 0;
  const total = subtotal + delivery;
  const setQty = (idx, q) => setItems(items.map((x, i) => (i === idx ? { ...x, qty: Math.max(1, Math.min(50, q)) } : x)));
  const remove = (idx) => setItems(items.filter((_, i) => i !== idx));
  const cart = items.map(({ product_id, variant, qty }) => ({ product_id, variant, qty }));
  const base = () => ({ cart, fulfil, phone, address, order_note: orderNote });

  function check() {
    if (problems.length) throw new Error('Please fix the items marked in red first.');
    if (!phone.trim()) throw new Error('Enter your phone number.');
    if (fulfil === 'delivery' && address.trim().length < 8) throw new Error('Enter the delivery address.');
  }
  async function submit(p) {
    check();
    const r = await api('/api/shop/order', { body: { ...base(), ...p } });
    setItems([]);
    if (r.url) return r;
    setDone({ ...r, reported: p.method === 'transfer' });
    return null;
  }
  async function office() {
    setErr(''); setBusy(true);
    try { check(); const r = await api('/api/shop/order', { body: { ...base(), method: 'office' } }); setItems([]); setDone({ ...r, office: true }); }
    catch (e) { setErr(e.message); } finally { setBusy(false); }
  }

  return (
    <>
      <div className="list">
        {lines.map((l, idx) => (
          <div className="row" key={`${l.product_id}-${l.variant}`} style={problems.includes(l) ? { background: '#fff3f3' } : null}>
            {l.p?.photo ? <img src={l.p.photo} alt="" style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 8 }} /> : <span style={{ fontSize: 28 }}>{'\u271D'}</span>}
            <div className="grow">
              <b>{l.p?.name || 'Item no longer available'}</b>{l.variant ? <span className="small muted"> &middot; {l.variant}</span> : null}
              {l.p && <div className="small">{fmt(l.p.price)} &times; {l.qty} = <b>{fmt(l.p.price * l.qty)}</b></div>}
              {l.p && !l.p.active && <div className="small err" style={{ margin: 0 }}>No longer sold</div>}
              {l.p && l.p.stock !== null && l.p.stock < l.qty && <div className="small err" style={{ margin: 0 }}>{l.p.stock ? `Only ${l.p.stock} left` : 'Sold out'}</div>}
              <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                <button className="btn ghost sm" onClick={() => setQty(idx, l.qty - 1)}>&minus;</button>
                <button className="btn ghost sm" onClick={() => setQty(idx, l.qty + 1)}>+</button>
                <button className="btn ghost sm" onClick={() => remove(idx)}>Remove</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <label style={{ marginTop: 0 }}>How do you want to receive it?</label>
        <div className="chips">
          <button type="button" className={`chip ${fulfil === 'pickup' ? 'on' : ''}`} onClick={() => setFulfil('pickup')}>Pick up</button>
          {settings.delivery_on && <button type="button" className={`chip ${fulfil === 'delivery' ? 'on' : ''}`} onClick={() => { setFulfil('delivery'); if (how === 'office') setHow('online'); }}>Delivery (+{fmt(settings.delivery_fee)})</button>}
        </div>
        <p className="small muted" style={{ margin: '6px 2px 0' }}>{fulfil === 'pickup' ? settings.pickup_note : settings.delivery_note}</p>
        {fulfil === 'delivery' && <><label>Delivery address</label><textarea rows={2} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="House number, street, area, nearest landmark" /></>}
        <label>Phone</label><input inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <label>Note (optional)</label><input value={orderNote} onChange={(e) => setOrderNote(e.target.value)} placeholder="e.g. engrave the name Chidinma" />
        <table className="tbl" style={{ marginTop: 12 }}><tbody>
          <tr><td>Items</td><td style={{ textAlign: 'right' }}>{fmt(subtotal)}</td></tr>
          {delivery > 0 && <tr><td>Delivery</td><td style={{ textAlign: 'right' }}>{fmt(delivery)}</td></tr>}
          <tr><td><b>Total</b></td><td style={{ textAlign: 'right' }}><b>{fmt(total)}</b></td></tr>
        </tbody></table>
      </div>

      <div className="card">
        <label style={{ marginTop: 0 }}>Payment</label>
        <div className="chips">
          {(pay.paystack || pay.account) && <button type="button" className={`chip ${how === 'online' ? 'on' : ''}`} onClick={() => setHow('online')}>Pay now</button>}
          {settings.pay_at_office && fulfil === 'pickup' && <button type="button" className={`chip ${how === 'office' ? 'on' : ''}`} onClick={() => setHow('office')}>Pay at the office</button>}
        </div>
        {how === 'online' ? <PayPanel paystack={pay.paystack} account={pay.account} amount={total} email={user.email} label="Pay" onSubmit={submit} onDone={() => {}} />
          : <>
            <p className="small muted">We will keep the items for you. Pay when you collect them.</p>
            {err && <div className="err">{err}</div>}
            <button className="btn block" disabled={busy} onClick={office}>{busy ? 'Placing order\u2026' : `Place order (${fmt(total)})`}</button>
          </>}
      </div>
    </>
  );
}
