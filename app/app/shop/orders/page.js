import Link from 'next/link';
import { getCurrent } from '@/lib/auth';
import { q } from '@/lib/db';
import { naira } from '@/lib/giving';
import { ORDER_STATUS } from '@/lib/shop';

export const dynamic = 'force-dynamic';
export default async function Orders() {
  const { user, parish } = await getCurrent();
  const rows = await q(`SELECT o.id, o.order_no, o.status, o.total_kobo, o.created_at, o.pay_at_office, (SELECT SUM(qty)::int FROM shop_order_items i WHERE i.order_id = o.id) AS n
    FROM shop_orders o WHERE o.user_id = $1 AND o.parish_id = $2 ORDER BY o.created_at DESC LIMIT 50`, [user.id, parish.id]);
  return (
    <div className="page">
      <Link href="/app/shop" className="small">&lsaquo; Shop</Link>
      <h1>My orders</h1>
      {rows.length ? <div className="list">{rows.map((o) => (
        <Link key={o.id} href={`/app/shop/orders/${o.id}`}>
          <div className="grow"><b>{o.order_no}</b> <span className="small muted">{o.n} item{o.n === 1 ? '' : 's'} &middot; {naira(o.total_kobo)}</span>
            <div className="small muted">{new Date(o.created_at).toLocaleDateString('en-NG', { dateStyle: 'medium', timeZone: 'Africa/Lagos' })}</div></div>
          <span className={`badge ${['paid', 'ready', 'completed'].includes(o.status) ? '' : o.status === 'cancelled' ? 'gray' : 'warn'}`}>{o.status === 'unpaid' && o.pay_at_office ? 'Pay at office' : ORDER_STATUS[o.status]}</span>
        </Link>
      ))}</div> : <p className="muted">No orders yet.</p>}
    </div>
  );
}
