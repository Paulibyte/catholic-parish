import { NextResponse } from 'next/server';
import { jsonError, requireMember } from '@/lib/auth';
import { naira } from '@/lib/giving';
import { createOrder, cancelOrder, shopSettings, notifyShopStaff, ShopError } from '@/lib/shop';
import { startPayment, PayError } from '@/lib/payments';
import { one } from '@/lib/db';

import { hit, tooMany } from '@/lib/ratelimit';

export const dynamic = 'force-dynamic';
export async function POST(req) {
  const { ctx, error } = await requireMember();
  if (error) return error;
  const lim = await hit(`pay:${ctx.user.id}`, 30, 3600);
  if (!lim.ok) return tooMany(lim.retryAfter, 'Too many payment attempts');
  if (!shopSettings(ctx.parish).on) return jsonError('The parish shop is closed at the moment.');
  const b = await req.json().catch(() => ({}));
  if (!['paystack', 'transfer', 'office'].includes(b.method)) return jsonError('Choose how you will pay.');
  const recent = await one(`SELECT COUNT(*)::int AS n FROM shop_orders WHERE user_id = $1 AND status = 'unpaid'`, [ctx.user.id]);
  if (recent.n >= 5) return jsonError('You have several unpaid orders. Please pay for or cancel them first (Shop \u2192 My orders).');
  let o;
  try { o = await createOrder(ctx, b.cart, { fulfil: b.fulfil, phone: b.phone, address: b.address, note: b.order_note, payAtOffice: b.method === 'office' }); }
  catch (e) { if (e instanceof ShopError) return jsonError(e.message); throw e; }
  if (b.method === 'office') {
    await notifyShopStaff(ctx.parish.id, `New order ${o.order_no} (pay at office)`, `${o.customer_name} \u00B7 ${naira(o.total_kobo)}`, `/admin/shop/orders/${o.id}`, `shop-new:${o.id}`);
    return NextResponse.json({ id: o.id, order_no: o.order_no });
  }
  try {
    const p = await startPayment(req, ctx, { purpose: 'shop', purposeId: o.id, fundName: `Shop order ${o.order_no}`, amountKobo: Number(o.total_kobo), method: b.method, email: b.email, proofPath: b.proof_path, note: b.method === 'transfer' ? b.note : null, callbackPath: '/app/shop/done' });
    if (p.reported) {
      await one(`UPDATE shop_orders SET status = 'awaiting' WHERE id = $1`, [o.id]);
      await notifyShopStaff(ctx.parish.id, `New order ${o.order_no} (transfer to confirm)`, `${o.customer_name} \u00B7 ${naira(o.total_kobo)}`, '/admin/giving', `shop-new:${o.id}`);
    }
    return NextResponse.json({ id: o.id, order_no: o.order_no, ...p });
  } catch (e) {
    await cancelOrder(o.id, 'Payment could not start.');
    if (e instanceof PayError) return jsonError(e.message);
    throw e;
  }
}
