import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { hallMonth } from '@/lib/bookings';

export const dynamic = 'force-dynamic';
export async function GET(req) {
  const { ctx, error } = await requireMember();
  if (error) return error;
  const sp = new URL(req.url).searchParams;
  const hall = await one('SELECT id FROM halls WHERE id = $1 AND parish_id = $2', [Number(sp.get('hall')) || 0, ctx.parish.id]);
  const ym = sp.get('ym') || '';
  if (!hall || !/^\d{4}-(0[1-9]|1[0-2])$/.test(ym)) return jsonError('Bad request');
  return NextResponse.json(await hallMonth(hall.id, ym));
}
