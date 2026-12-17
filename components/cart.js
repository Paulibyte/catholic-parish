'use client';
// The cart lives on the phone (localStorage), one per parish. Prices and stock are re-checked by the server at checkout.
import { useEffect, useState } from 'react';

const key = (pid) => `pc-cart-${pid}`;
export function readCart(pid) { try { return JSON.parse(localStorage.getItem(key(pid)) || '[]'); } catch { return []; } }
export function writeCart(pid, items) {
  try { localStorage.setItem(key(pid), JSON.stringify(items)); } catch {}
  window.dispatchEvent(new Event('pc-cart'));
}
export function addToCart(pid, { product_id, variant = null, qty = 1 }) {
  const items = readCart(pid);
  const i = items.findIndex((x) => x.product_id === product_id && (x.variant || null) === (variant || null));
  if (i >= 0) items[i].qty = Math.min(50, items[i].qty + qty); else items.push({ product_id, variant, qty });
  writeCart(pid, items);
}
export function useCart(pid) {
  const [items, setItems] = useState([]);
  useEffect(() => {
    const load = () => setItems(readCart(pid));
    load(); window.addEventListener('pc-cart', load); window.addEventListener('storage', load);
    return () => { window.removeEventListener('pc-cart', load); window.removeEventListener('storage', load); };
  }, [pid]);
  return [items, (next) => writeCart(pid, next)];
}
