import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';

export const dynamic = 'force-dynamic';
// Members may cancel an intention they have not paid for, or a hall request that is not yet paid.
export async function POST(req) {
  const { ctx, error } = await requireMember();
  if (error) return error;
  const { kind, id } = await req.json().catch(() => ({}));
  if (kind === 'intention') {
    const r = await one(`UPDATE mass_intentions SET status = 'cancelled' WHERE id = $1 AND user_id = $2 AND status = 'unpaid' RETURNING id`, [Number(id) || 0, ctx.user.id]);
    return r ? NextResponse.json({ ok: true }) : jsonError('Paid intentions can only be changed by the parish office.');
  }
  if (kind === 'hall') {
    const r = await one(`UPDATE hall_bookings SET status = 'cancelled' WHERE id = $1 AND user_id = $2 AND status IN ('requested','approved')
      AND NOT EXISTS (SELECT 1 FROM gifts WHERE purpose = 'hall' AND purpose_id = $1 AND status IN ('paid','reported')) RETURNING id`, [Number(id) || 0, ctx.user.id]);
    return r ? NextResponse.json({ ok: true }) : jsonError('Bookings with a payment can only be cancelled by the parish office.');
  }
  return jsonError('Unknown booking.');
}
