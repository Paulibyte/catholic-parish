import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { bookingSettings } from '@/lib/bookings';

export const dynamic = 'force-dynamic';
export async function POST(req) {
  const { ctx, error } = await requireMember();
  if (error) return error;
  if (!bookingSettings(ctx.parish).prayer_on) return jsonError('Prayer requests are closed at the moment.');
  const b = await req.json().catch(() => ({}));
  const text = String(b.request || '').trim().slice(0, 1000);
  if (text.length < 3) return jsonError('Write your prayer request.');
  const recent = await one(`SELECT COUNT(*)::int AS n FROM prayer_requests WHERE user_id = $1 AND created_at > now() - interval '1 day'`, [ctx.user.id]);
  if (recent.n >= 10) return jsonError('You have sent many requests today. Please try again tomorrow.');
  const r = await one('INSERT INTO prayer_requests (parish_id, user_id, name, request, anonymous) VALUES ($1,$2,$3,$4,$5) RETURNING id',
    [ctx.parish.id, ctx.user.id, ctx.user.name, text, Boolean(b.anonymous)]);
  return NextResponse.json({ ok: true, id: r.id });
}
