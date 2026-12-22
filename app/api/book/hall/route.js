import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { bookingSettings, hallClash, lagosToday, addDays, SLOTS, EVENT_TYPES, prettyDate, notifyStaff } from '@/lib/bookings';

import { hit, tooMany } from '@/lib/ratelimit';

export const dynamic = 'force-dynamic';
export async function POST(req) {
  const { ctx, error } = await requireMember();
  if (error) return error;
  const lim = await hit(`hallreq:${ctx.user.id}`, 10, 86400);
  if (!lim.ok) return tooMany(lim.retryAfter, 'Too many hall requests today');
  const s = bookingSettings(ctx.parish);
  if (!s.hall_on) return jsonError('Hall booking is not open in the app. Please contact the parish office.');
  const b = await req.json().catch(() => ({}));
  const hall = await one('SELECT * FROM halls WHERE id = $1 AND parish_id = $2 AND active', [Number(b.hall_id) || 0, ctx.parish.id]);
  if (!hall) return jsonError('Choose a hall.');
  const date = String(b.date || '');
  const earliest = addDays(lagosToday(), s.hall_min_days);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return jsonError('Choose the date of the event.');
  if (date < earliest) return jsonError(`Please book at least ${s.hall_min_days} days ahead. For sooner dates, call the parish office.`);
  if (date > addDays(lagosToday(), s.hall_days_ahead)) return jsonError('That date is too far ahead to book yet.');
  if (!SLOTS[b.slot]) return jsonError('Choose full day, morning or evening.');
  if (b.slot !== 'full' && !hall.price_half_kobo && hall.price_full_kobo) return jsonError('This hall is only booked for the full day.');
  const type = EVENT_TYPES.includes(b.event_type) ? b.event_type : null;
  if (!type) return jsonError('Choose the kind of event.');
  const name = String(b.contact_name || ctx.user.name).trim().slice(0, 120);
  const phone = String(b.contact_phone || ctx.user.phone || '').trim().slice(0, 30);
  if (!phone) return jsonError('Give a phone number the parish office can call.');
  const guests = b.guests ? Math.max(1, Math.min(100000, Math.round(Number(b.guests)))) : null;
  const clash = await hallClash(hall.id, date, b.slot);
  if (clash) return jsonError(clash);
  const price = b.slot === 'full' ? hall.price_full_kobo : (hall.price_half_kobo || hall.price_full_kobo);
  const r = await one(`INSERT INTO hall_bookings (parish_id, hall_id, user_id, event_date, slot, event_type, title, guests, contact_name, contact_phone, notes, price_kobo, deposit_kobo)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id`,
    [ctx.parish.id, hall.id, ctx.user.id, date, b.slot, type, String(b.title || '').trim().slice(0, 120) || null, guests, name, phone, String(b.notes || '').trim().slice(0, 600) || null, price, hall.deposit_kobo]);
  await notifyStaff(ctx.parish.id, 'New hall booking request', `${type}, ${prettyDate(date)} (${SLOTS[b.slot].split(' (')[0]}) — ${name}`, '/admin/bookings/hall', `hall-req:${r.id}`);
  return NextResponse.json({ ok: true, id: r.id });
}
