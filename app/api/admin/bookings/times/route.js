import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { BOOKING_ROLES } from '@/lib/bookings';

export const dynamic = 'force-dynamic';
export async function POST(req) {
  const { ctx, error } = await requireMember({ roles: BOOKING_ROLES });
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  const wd = Number(b.weekday);
  if (!(wd >= 0 && wd <= 6) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(b.time || '')) return jsonError('Choose the day and time.');
  const max = b.max_intentions ? Math.max(1, Math.round(Number(b.max_intentions))) : null;
  const vals = [wd, b.time, String(b.label || '').trim().slice(0, 60) || null, max, b.active !== false];
  const r = b.id
    ? await one('UPDATE mass_times SET weekday=$1, time=$2, label=$3, max_intentions=$4, active=$5 WHERE id=$6 AND parish_id=$7 RETURNING id', [...vals, b.id, ctx.parish.id])
    : await one('INSERT INTO mass_times (weekday, time, label, max_intentions, active, parish_id) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id', [...vals, ctx.parish.id]);
  return r ? NextResponse.json(r) : jsonError('Not found', 404);
}
export async function DELETE(req) {
  const { ctx, error } = await requireMember({ roles: BOOKING_ROLES });
  if (error) return error;
  await one('DELETE FROM mass_times WHERE id = $1 AND parish_id = $2', [Number(new URL(req.url).searchParams.get('id')), ctx.parish.id]);
  return NextResponse.json({ ok: true });
}
