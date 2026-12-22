// Pay for an unpaid order (Paystack was abandoned, a transfer was not confirmed, or the member chose to pay at the office and changed their mind).
import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { startPayment, PayError } from '@/lib/payments';

import { hit, tooMany } from '@/lib/ratelimit';

export const dynamic = 'force-dynamic';
export async function POST(req) {
  const { ctx, error } = await requireMember();
  if (error) return error;
  const lim = await hit(`pay:${ctx.user.id}`, 30, 3600);
  if (!lim.ok) return tooMany(lim.retryAfter, 'Too many payment attempts');
  const b = await req.json().catch(() => ({}));
  const o = await one('SELECT * FROM shop_orders WHERE id = $1 AND user_id = $2 AND parish_id = $3', [Number(b.id) || 0, ctx.user.id, ctx.parish.id]);
  if (!o || o.status !== 'unpaid') return jsonError('This order does not need payment.');
  try {
    const p = await startPayment(req, ctx, { purpose: 'shop', purposeId: o.id, fundName: `Shop order ${o.order_no}`, amountKobo: Number(o.total_kobo), method: b.method, email: b.email, proofPath: b.proof_path, note: b.note, callbackPath: '/app/shop/done' });
    if (p.reported) await one(`UPDATE shop_orders SET status = 'awaiting' WHERE id = $1`, [o.id]);
    return NextResponse.json(p);
  } catch (e) { if (e instanceof PayError) return jsonError(e.message); throw e; }
}
