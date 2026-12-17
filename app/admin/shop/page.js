import Link from 'next/link';
import { q, one } from '@/lib/db';
import { naira } from '@/lib/giving';
import { ORDER_STATUS } from '@/lib/shop';
import { shopPage } from '@/lib/shopAdmin';
import ShopTabs from '@/components/admin/ShopTabs';

export const dynamic = 'force-dynamic';
const VIEWS = [['prep', 'To prepare', `status = 'paid'`], ['ready', 'Ready / out', `status = 'ready'`], ['office', 'Pay at office', `status = 'unpaid' AND pay_at_office`],
  ['waiting', 'Waiting for payment', `(status = 'awaiting' OR (status = 'unpaid' AND NOT pay_at_office))`], ['done', 'Completed', `status = 'completed'`], ['cancelled', 'Cancelled', `status = 'cancelled'`]];

export default async function ShopOrders({ searchParams }) {
  const { parish, role, counts } = await shopPage();
  const view = VIEWS.find((v) => v[0] === searchParams?.view) || VIEWS[0];
  const rows = await q(`SELECT o.*, (SELECT string_agg(i.qty || ' \u00D7 ' || i.name || COALESCE(' (' || i.variant || ')', ''), ', ' ORDER BY i.id) FROM shop_order_items i WHERE i.order_id = o.id) AS items
    FROM shop_orders o WHERE o.parish_id = $1 AND ${view[2]} ORDER BY o.created_at ${['done', 'cancelled'].includes(view[0]) ? 'DESC' : 'ASC'} LIMIT 200`, [parish.id]);
  const sums = await one(`SELECT COALESCE(SUM(total_kobo) FILTER (WHERE paid_at > date_trunc('month', now())), 0)::bigint AS month FROM shop_orders WHERE parish_id = $1 AND status IN ('paid','ready','completed')`, [parish.id]);
  const low = await q(`SELECT id, name, stock FROM shop_products WHERE parish_id = $1 AND active AND stock IS NOT NULL AND stock <= 3 ORDER BY stock, name LIMIT 10`, [parish.id]);
  return (
    <>
      <h1>Parish Shop</h1>
      <ShopTabs active="/admin/shop" counts={counts} settings={role !== 'shop'} />
      <div className="stat-row">
        <div className="tile"><div className="muted small">Sales this month</div><div className="n">{naira(sums.month)}</div></div>
        <div className="tile"><div className="muted small">To prepare</div><div className="n">{counts.prep}</div></div>
        <div className="tile"><div className="muted small">Pay at office</div><div className="n">{counts.office}</div></div>
      </div>
      {low.length > 0 && <p className="small" style={{ background: '#fff8ee', padding: '8px 12px', borderRadius: 10 }}><b>Running low:</b> {low.map((p) => <Link key={p.id} href={`/admin/shop/products?edit=${p.id}`} style={{ marginRight: 8 }}>{p.name} ({p.stock})</Link>)}</p>}
      <div className="chips" style={{ marginBottom: 10 }}>{VIEWS.map(([k, l]) => <Link key={k} href={`/admin/shop?view=${k}`} className={`chip ${k === view[0] ? 'on' : ''}`}>{l}</Link>)}</div>
      {rows.length ? <div className="list">{rows.map((o) => (
        <Link key={o.id} href={`/admin/shop/orders/${o.id}`}>
          <div className="grow">
            <b>{o.order_no}</b> &middot; {o.customer_name} <span className="small muted">{o.phone}</span>
            <div className="small">{o.items}</div>
            <div className="small muted">{naira(o.total_kobo)} &middot; {o.fulfil === 'delivery' ? 'Delivery' : 'Pickup'} &middot; {new Date(o.created_at).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Lagos' })}</div>
          </div>
          <span className="badge gray">{o.status === 'unpaid' && o.pay_at_office ? 'Pay at office' : ORDER_STATUS[o.status]}</span>
        </Link>
      ))}</div> : <p className="muted">No orders here.</p>}
      {view[0] === 'waiting' && <p className="small muted">Transfers for orders are confirmed under Giving. Unpaid online orders are cancelled automatically after the time set in Settings, and the items go back on the shelf.</p>}
    </>
  );
}
