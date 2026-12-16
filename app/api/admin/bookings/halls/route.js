import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { BOOKING_ROLES } from '@/lib/bookings';

export const dynamic = 'force-dynamic';
const kobo = (v) => (v === '' || v == null ? null : Math.round(Number(v) * 100));
export async function POST(req) {
  const { ctx, error } = await requireMember({ roles: BOOKING_ROLES });
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  const name = String(b.name || '').trim().slice(0, 80);
  if (!name) return jsonError('Give the hall a name.');
  const prices = [kobo(b.price_full), kobo(b.price_half), kobo(b.deposit)];
  if (prices.some((p) => p !== null && !(p >= 0 && p < 1e11))) return jsonError('Check the prices.');
  const photo = typeof b.photo_path === 'string' && b.photo_path.startsWith(`parish-${ctx.parish.id}/`) ? b.photo_path : null;
  const vals = [name, b.capacity ? Math.round(Number(b.capacity)) || null : null, String(b.description || '').trim().slice(0, 600) || null, photo, ...prices,
    String(b.rules || '').trim().slice(0, 2000) || null, b.active !== false, Number(b.sort_order) || 100];
  const r = b.id
    ? await one('UPDATE halls SET name=$1, capacity=$2, description=$3, photo_path=$4, price_full_kobo=$5, price_half_kobo=$6, deposit_kobo=$7, rules=$8, active=$9, sort_order=$10 WHERE id=$11 AND parish_id=$12 RETURNING id', [...vals, b.id, ctx.parish.id])
    : await one('INSERT INTO halls (name, capacity, description, photo_path, price_full_kobo, price_half_kobo, deposit_kobo, rules, active, sort_order, parish_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id', [...vals, ctx.parish.id]);
  return r ? NextResponse.json(r) : jsonError('Not found', 404);
}
