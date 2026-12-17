'use client';
import { useState } from 'react';
import Link from 'next/link';
import { addToCart } from './cart';

export default function AddToCart({ pid, product }) {
  const [variant, setVariant] = useState(product.variants[0] || null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const soldOut = product.stock === 0;
  const max = product.stock ?? 50;
  return (
    <div>
      {product.variants.length > 0 && <>
        <label>Choose</label>
        <div className="chips">{product.variants.map((v) => <button key={v} type="button" className={`chip ${v === variant ? 'on' : ''}`} onClick={() => setVariant(v)}>{v}</button>)}</div>
      </>}
      {!soldOut && <>
        <label>Quantity</label>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button type="button" className="btn ghost sm" onClick={() => setQty(Math.max(1, qty - 1))}>&minus;</button>
          <b style={{ minWidth: 24, textAlign: 'center' }}>{qty}</b>
          <button type="button" className="btn ghost sm" onClick={() => setQty(Math.min(max, 50, qty + 1))}>+</button>
          {product.stock !== null && product.stock <= 5 && <span className="small muted">Only {product.stock} left</span>}
        </div>
      </>}
      {soldOut ? <p className="err">Sold out. Check back soon.</p> : added ? (
        <div className="row-actions" style={{ marginTop: 14 }}>
          <Link className="btn" href="/app/shop/cart">Go to cart</Link>
          <Link className="btn ghost" href="/app/shop">Keep shopping</Link>
        </div>
      ) : <button className="btn block" style={{ marginTop: 14 }} onClick={() => { addToCart(pid, { product_id: product.id, variant, qty }); setAdded(true); }}>Add to cart</button>}
      {added && <p className="small" style={{ color: 'var(--brand)', marginTop: 8 }}>{'\u2713'} Added to your cart</p>}
    </div>
  );
}
