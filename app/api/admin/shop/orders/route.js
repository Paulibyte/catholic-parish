import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { SHOP_ROLES, cancelOrder, notifyOrder } from '@/lib/shop';
import { newReference, markPaid } from '@/lib/giving';

import { audit } from '@/lib/audit';

export const dynamic = 'force-dynamic';
export async function PATCH(req) {
  const { ctx, error } = await requireMember({ roles: SHOP_ROLES });
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  const o = await one('SELECT * FROM shop_orders WHERE id = $1 AND parish_id = $2', [Number(b.id) || 0, ctx.parish.id]);
  if (!o) return jsonError('Not found', 404);
  const note = String(b.note || '').trim().slice(0, 300) || null;

  if (b.action === 'paid' && o.status === 'unpaid') {
    const g = await one(`INSERT INTO gifts (parish_id, user_id, fund_name, amount_kobo, purpose, purpose_id, method, status, reference, donor_name, donor_phone, recorded_by)
      VALUES ($1,$2,$3,$4,'shop',$5,$6,'pending',$7,$8,$9,$10) RETURNING id`,
      [ctx.parish.id, o.user_id, `Shop order ${o.order_no}`, o.total_kobo, o.id, ['cash', 'pos', 'transfer'].includes(b.method) ? b.method : 'cash', newReference('REC'), o.customer_name, o.phone, ctx.user.id]);
    const done = await markPaid(g.id, { by: ctx.user.id });
    await audit(ctx, 'shop.paid_at_office', { order: o.order_no, amount_kobo: Number(o.total_kobo), receipt: done.receipt_no }, req);
    if (b.collected) await one(`UPDATE shop_orders SET status = 'completed', completed_at = now(), handled_by = $2 WHERE id = $1`, [o.id, ctx.user.id]);
    return NextResponse.json({ receipt_no: done.receipt_no, status: b.collected ? 'completed' : 'paid' });
  }
  if (b.action === 'ready' && o.status === 'paid') {
    await one(`UPDATE shop_orders SET status = 'ready', ready_at = now(), handled_by = $2, staff_note = COALESCE($3, staff_note) WHERE id = $1`, [o.id, ctx.user.id, note]);
    await notifyOrder(o, o.fulfil === 'delivery' ? `Order ${o.order_no} is on its way` : `Order ${o.order_no} is ready for pickup`,
      `${o.fulfil === 'delivery' ? 'Our delivery person will call you.' : 'Please collect it at the parish office.'}${note ? ` ${note}` : ''}`);
    return NextResponse.json({ status: 'ready' });
  }
  if (b.action === 'complete' && ['paid', 'ready'].includes(o.status)) {
    await one(`UPDATE shop_orders SET status = 'completed', completed_at = now(), handled_by = $2 WHERE id = $1`, [o.id, ctx.user.id]);
    return NextResponse.json({ status: 'completed' });
  }
  if (b.action === 'cancel' && !['completed', 'cancelled'].includes(o.status)) {
    const c = await cancelOrder(o.id, note);
    await audit(ctx, 'shop.order_cancelled', { order: o.order_no, was: o.status, note }, req);
    const paid = ['paid', 'ready'].includes(o.status);
    await notifyOrder(c, `Order ${o.order_no} cancelled`, `${note || 'The parish office cancelled this order.'}${paid ? ' Please contact the parish office about your refund.' : ''}`);
    return NextResponse.json({ status: 'cancelled' });
  }
  return jsonError('That change is not possible for this order.');
}
