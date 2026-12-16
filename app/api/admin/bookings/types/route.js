import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { BOOKING_ROLES } from '@/lib/bookings';

export const dynamic = 'force-dynamic';
export async function POST(req) {
  const { ctx, error } = await requireMember({ roles: BOOKING_ROLES });
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  const name = String(b.name || '').trim().slice(0, 80);
  if (!name) return jsonError('Give it a name.');
  const kobo = Math.round(Number(b.stipend || 0) * 100);
  if (!(kobo >= 0) || kobo > 5e9) return jsonError('Check the stipend.');
  const vals = [name, kobo, String(b.description || '').trim().slice(0, 300) || null, b.active !== false, Number(b.sort_order) || 100];
  const r = b.id
    ? await one('UPDATE intention_types SET name=$1, stipend_kobo=$2, description=$3, active=$4, sort_order=$5 WHERE id=$6 AND parish_id=$7 RETURNING id', [...vals, b.id, ctx.parish.id])
    : await one('INSERT INTO intention_types (name, stipend_kobo, description, active, sort_order, parish_id) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id', [...vals, ctx.parish.id]);
  return r ? NextResponse.json(r) : jsonError('Not found', 404);
}
