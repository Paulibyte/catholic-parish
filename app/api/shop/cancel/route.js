import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { cancelOrder } from '@/lib/shop';

export const dynamic = 'force-dynamic';
// Members may cancel an order they have not paid for (nothing paid or waiting to be confirmed).
export async function POST(req) {
  const { ctx, error } = await requireMember();
  if (error) return error;
  const { id } = await req.json().catch(() => ({}));
  const o = await one(`SELECT * FROM shop_orders WHERE id = $1 AND user_id = $2 AND status = 'unpaid'
    AND NOT EXISTS (SELECT 1 FROM gifts g WHERE g.purpose = 'shop' AND g.purpose_id = $1 AND g.status IN ('paid','reported'))`, [Number(id) || 0, ctx.user.id]);
  if (!o) return jsonError('Paid orders can only be cancelled by the parish office.');
  await cancelOrder(o.id, 'Cancelled by the customer.');
  return NextResponse.json({ ok: true });
}
