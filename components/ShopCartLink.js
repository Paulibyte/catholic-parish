'use client';
import Link from 'next/link';
import { useCart } from './cart';
export default function ShopCartLink({ pid }) {
  const [items] = useCart(pid);
  const n = items.reduce((a, i) => a + i.qty, 0);
  return <Link href="/app/shop/cart" className="btn ghost sm">{'\u{1F6D2}'} Cart{n ? <span className="unread-dot" style={{ marginLeft: 6 }}>{n}</span> : null}</Link>;
}
