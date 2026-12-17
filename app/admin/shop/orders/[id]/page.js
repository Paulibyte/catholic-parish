import Link from 'next/link';
import { notFound } from 'next/navigation';
import { one, q } from '@/lib/db';
import { naira } from '@/lib/giving';
import { ORDER_STATUS, orderItems } from '@/lib/shop';
import { shopPage } from '@/lib/shopAdmin';
import ShopOrderActions from '@/components/admin/ShopOrderActions';
import PrintButton from '@/components/PrintButton';

export const dynamic = 'force-dynamic';
export default async function StaffOrder({ params }) {
  const { parish } = await shopPage();
  const o = await one('SELECT o.*, h.name AS handler FROM shop_orders o LEFT JOIN users h ON h.id = o.handled_by WHERE o.id = $1 AND o.parish_id = $2', [Number(params.id) || 0, parish.id]);
  if (!o) notFound();
  const items = await orderItems(o.id);
  const pays = await q(`SELECT id, receipt_no, amount_kobo, method, status FROM gifts WHERE purpose = 'shop' AND purpose_id = $1 AND status IN ('paid','reported') ORDER BY id`, [o.id]);
  const d = (t) => t && new Date(t).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Lagos' });
  return (
    <div style={{ maxWidth: 700 }}>
      <div className="no-print" style={{ display: 'flex', alignItems: 'center' }}><Link href="/admin/shop" className="small" style={{ flex: 1 }}>&lsaquo; Orders</Link><PrintButton label="Print packing slip" /></div>
      <h2 style={{ marginBottom: 2 }}>Order {o.order_no}</h2>
      <p className="small muted" style={{ marginTop: 0 }}>{parish.name} &middot; {d(o.created_at)}</p>
      <span className="badge">{o.status === 'unpaid' && o.pay_at_office ? 'Pay at office' : ORDER_STATUS[o.status]}</span>
      <div className="card" style={{ marginTop: 10 }}>
        <b>{o.customer_name}</b> &middot; <a href={`tel:${o.phone}`}>{o.phone}</a>
        <div className="small">{o.fulfil === 'delivery' ? <>Deliver to: <b>{o.address}</b></> : 'Pickup at the parish office'}</div>
        {o.note && <div className="small">Note: &ldquo;{o.note}&rdquo;</div>}
      </div>
      <div className="card" style={{ padding: 8 }}>
        <table className="tbl"><thead><tr><th>Item</th><th>Qty</th><th style={{ textAlign: 'right' }}>Amount</th></tr></thead><tbody>
          {items.map((i) => <tr key={i.id}><td>{i.name}{i.variant ? ` (${i.variant})` : ''}</td><td>{i.qty}</td><td style={{ textAlign: 'right' }}>{naira(Number(i.price_kobo) * i.qty)}</td></tr>)}
          {Number(o.delivery_kobo) > 0 && <tr><td>Delivery</td><td /><td style={{ textAlign: 'right' }}>{naira(o.delivery_kobo)}</td></tr>}
          <tr><td><b>Total</b></td><td /><td style={{ textAlign: 'right' }}><b>{naira(o.total_kobo)}</b></td></tr>
        </tbody></table>
      </div>
      <p className="small">
        {pays.map((p) => <span key={p.id} style={{ marginRight: 10 }}>{p.status === 'paid' ? <Link href={`/app/give/receipt/${p.id}`}>Receipt {p.receipt_no}</Link> : 'Transfer reported \u2013 confirm under Giving'} ({naira(p.amount_kobo)}, {p.method})</span>)}
        {o.paid_at && <> &middot; Paid {d(o.paid_at)}</>}{o.ready_at && <> &middot; Ready {d(o.ready_at)}</>}{o.completed_at && <> &middot; Completed {d(o.completed_at)}</>}{o.handler && <> &middot; by {o.handler}</>}
      </p>
      {o.staff_note && <p className="small"><i>Note: {o.staff_note}</i></p>}
      <div className="no-print"><ShopOrderActions id={o.id} status={o.status} fulfil={o.fulfil} payAtOffice={o.pay_at_office} total={naira(o.total_kobo)} reported={pays.some((p) => p.status === 'reported')} /></div>
    </div>
  );
}
