import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCurrent } from '@/lib/auth';
import { one } from '@/lib/db';
import { naira } from '@/lib/giving';
import { ORDER_STATUS, orderItems } from '@/lib/shop';
import { payInfo } from '@/lib/payments';
import OrderActions from '@/components/OrderActions';

export const dynamic = 'force-dynamic';
export default async function Order({ params }) {
  const { user, parish } = await getCurrent();
  const o = await one('SELECT * FROM shop_orders WHERE id = $1 AND user_id = $2 AND parish_id = $3', [Number(params.id) || 0, user.id, parish.id]);
  if (!o) notFound();
  const items = await orderItems(o.id);
  const receipt = await one(`SELECT id, receipt_no FROM gifts WHERE purpose = 'shop' AND purpose_id = $1 AND status = 'paid' ORDER BY id DESC LIMIT 1`, [o.id]);
  const reported = await one(`SELECT 1 FROM gifts WHERE purpose = 'shop' AND purpose_id = $1 AND status = 'reported'`, [o.id]);
  const steps = [['Ordered', o.created_at], ['Paid', o.paid_at], [o.fulfil === 'delivery' ? 'On its way' : 'Ready for pickup', o.ready_at], [o.fulfil === 'delivery' ? 'Delivered' : 'Collected', o.completed_at]];
  const d = (t) => t && new Date(t).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Lagos' });
  return (
    <div className="page">
      <Link href="/app/shop/orders" className="small">&lsaquo; My orders</Link>
      <h1 style={{ marginBottom: 4 }}>Order {o.order_no}</h1>
      <span className={`badge ${['paid', 'ready', 'completed'].includes(o.status) ? '' : o.status === 'cancelled' ? 'gray' : 'warn'}`}>{o.status === 'unpaid' && o.pay_at_office ? 'Pay when you collect' : ORDER_STATUS[o.status]}</span>
      {o.status !== 'cancelled' && <ol className="steps">{steps.map(([l, t]) => <li key={l} className={t ? 'done' : ''}><b>{l}</b>{t ? <span className="small muted"> {d(t)}</span> : null}</li>)}</ol>}
      {o.status === 'cancelled' && <p className="small muted">Cancelled {d(o.cancelled_at)}{o.staff_note ? ` \u00B7 ${o.staff_note}` : ''}</p>}
      <div className="card" style={{ padding: 8 }}>
        <table className="tbl"><tbody>
          {items.map((i) => <tr key={i.id}><td>{i.name}{i.variant ? <span className="small muted"> ({i.variant})</span> : null}</td><td className="small">&times;{i.qty}</td><td style={{ textAlign: 'right' }}>{naira(Number(i.price_kobo) * i.qty)}</td></tr>)}
          {Number(o.delivery_kobo) > 0 && <tr><td>Delivery</td><td /><td style={{ textAlign: 'right' }}>{naira(o.delivery_kobo)}</td></tr>}
          <tr><td><b>Total</b></td><td /><td style={{ textAlign: 'right' }}><b>{naira(o.total_kobo)}</b></td></tr>
        </tbody></table>
      </div>
      <p className="small">{o.fulfil === 'delivery' ? <>Delivery to: {o.address}</> : 'Pick up at the parish office.'} &middot; {o.phone}</p>
      {o.staff_note && o.status !== 'cancelled' && <p className="small"><i>Parish office: {o.staff_note}</i></p>}
      {receipt && <p><Link href={`/app/give/receipt/${receipt.id}`}>Receipt {receipt.receipt_no} &rsaquo;</Link></p>}
      {o.status === 'unpaid' && !reported && <OrderActions id={o.id} total={Number(o.total_kobo) / 100} pay={await payInfo(parish, 'shop')} email={user.email || ''} payAtOffice={o.pay_at_office} />}
    </div>
  );
}
