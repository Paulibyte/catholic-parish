import { NextResponse } from 'next/server';
import { jsonError, requireMember } from '@/lib/auth';
import { massesOn, bookingSettings, lagosToday, addDays } from '@/lib/bookings';

export const dynamic = 'force-dynamic';
export async function GET(req) {
  const { ctx, error } = await requireMember();
  if (error) return error;
  const date = new URL(req.url).searchParams.get('date') || '';
  const s = bookingSettings(ctx.parish);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < lagosToday() || date > addDays(lagosToday(), s.days_ahead)) return jsonError('Choose a date within the booking period.');
  return NextResponse.json(await massesOn(ctx.parish, date));
}
