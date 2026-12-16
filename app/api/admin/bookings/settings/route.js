import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { BOOKING_ROLES } from '@/lib/bookings';

export const dynamic = 'force-dynamic';
const int = (v, lo, hi, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
export async function PUT(req) {
  const { ctx, error } = await requireMember({ roles: BOOKING_ROLES });
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  const acc = async (id) => (id ? (await one('SELECT id FROM parish_accounts WHERE id = $1 AND parish_id = $2 AND active', [Number(id), ctx.parish.id]))?.id || null : null);
  const s = {
    mass_on: b.mass_on !== false, prayer_on: b.prayer_on !== false, hall_on: b.hall_on !== false,
    cutoff_hours: int(b.cutoff_hours, 0, 168, 12), days_ahead: int(b.days_ahead, 1, 730, 90),
    hall_days_ahead: int(b.hall_days_ahead, 7, 1095, 365), hall_min_days: int(b.hall_min_days, 0, 180, 7),
    office_note: String(b.office_note || '').slice(0, 300),
    mass_account_id: await acc(b.mass_account_id), hall_account_id: await acc(b.hall_account_id),
  };
  await one('UPDATE parishes SET booking_settings = $2 WHERE id = $1', [ctx.parish.id, s]);
  return NextResponse.json(s);
}
