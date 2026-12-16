import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { BOOKING_ROLES } from '@/lib/bookings';

export const dynamic = 'force-dynamic';
// Close a day for the hall(s): parish events, renovation, Holy Week...
export async function POST(req) {
  const { ctx, error } = await requireMember({ roles: BOOKING_ROLES });
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.day || '')) return jsonError('Choose the date.');
  const hall = b.hall_id ? await one('SELECT id FROM halls WHERE id = $1 AND parish_id = $2', [b.hall_id, ctx.parish.id]) : null;
  const r = await one('INSERT INTO hall_blocks (parish_id, hall_id, day, reason) VALUES ($1,$2,$3,$4) RETURNING id', [ctx.parish.id, hall?.id || null, b.day, String(b.reason || '').trim().slice(0, 120) || null]);
  return NextResponse.json(r);
}
export async function DELETE(req) {
  const { ctx, error } = await requireMember({ roles: BOOKING_ROLES });
  if (error) return error;
  await one('DELETE FROM hall_blocks WHERE id = $1 AND parish_id = $2', [Number(new URL(req.url).searchParams.get('id')), ctx.parish.id]);
  return NextResponse.json({ ok: true });
}
