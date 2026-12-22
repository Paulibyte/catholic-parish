import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { massesOn, bookingSettings, lagosToday, addDays, prettyDate, prettyTime, notifyUser } from '@/lib/bookings';
import { startPayment, PayError } from '@/lib/payments';

import { hit, tooMany } from '@/lib/ratelimit';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const { ctx, error } = await requireMember();
  if (error) return error;
  const lim = await hit(`pay:${ctx.user.id}`, 30, 3600);
  if (!lim.ok) return tooMany(lim.retryAfter, 'Too many payment attempts');
  const s = bookingSettings(ctx.parish);
  if (!s.mass_on) return jsonError('Mass intentions are not open in the app. Please book at the parish office.');
  const b = await req.json().catch(() => ({}));
  const type = await one('SELECT * FROM intention_types WHERE id = $1 AND parish_id = $2 AND active', [Number(b.type_id) || 0, ctx.parish.id]);
  if (!type) return jsonError('Choose the kind of intention.');
  const date = String(b.date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < lagosToday() || date > addDays(lagosToday(), s.days_ahead)) return jsonError('Choose a date within the booking period.');
  const mass = (await massesOn(ctx.parish, date)).find((m) => m.time === b.time);
  if (!mass) return jsonError('Choose one of the Masses on that day.');
  if (mass.closed) return jsonError(`Intentions for that Mass closed ${s.cutoff_hours} hours before it. Please choose a later Mass.`);
  if (mass.full) return jsonError('That Mass is full. Please choose another Mass.');
  const intention = String(b.intention || '').trim().slice(0, 300);
  if (intention.length < 3) return jsonError('Write the intention, e.g. "For the repose of the soul of Late Mr Peter Okeke".');
  const requestedBy = String(b.requested_by || ctx.user.name).trim().slice(0, 120);
  const min = Number(type.stipend_kobo);
  const amount = Math.round(Number(b.amount || min / 100) * 100);
  if (min && amount < min) return jsonError(`The stipend for ${type.name} is at least ₦${(min / 100).toLocaleString()}.`);
  if (amount > 50_000_000) return jsonError('Please contact the parish office for this amount.');

  const m = await one(`INSERT INTO mass_intentions (parish_id, user_id, type_id, type_name, mass_date, mass_time, mass_label, intention, requested_by, phone, amount_kobo, status)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
    [ctx.parish.id, ctx.user.id, type.id, type.name, date, mass.time, mass.label, intention, requestedBy, ctx.user.phone || String(b.phone || '').slice(0, 30) || null, amount, amount ? 'unpaid' : 'booked']);
  if (!amount) {
    await notifyUser(ctx.parish.id, ctx.user.id, 'Mass intention booked', `${type.name}: ${intention.slice(0, 80)} — ${prettyDate(date)}, ${prettyTime(mass.time)} Mass.`, '/app/book/mine', `int-booked:${m.id}`);
    return NextResponse.json({ ok: true, id: m.id, booked: true });
  }
  try {
    const p = await startPayment(req, ctx, { purpose: 'intention', purposeId: m.id, fundName: `Mass intention (${type.name})`, amountKobo: amount, method: b.method, email: b.email, proofPath: b.proof_path,
      note: b.method === 'transfer' ? b.note : `${prettyDate(date)} ${prettyTime(mass.time)}: ${intention}` });
    if (p.reported) await one(`UPDATE mass_intentions SET status = 'awaiting' WHERE id = $1`, [m.id]);
    return NextResponse.json({ ok: true, id: m.id, ...p });
  } catch (e) {
    await one(`UPDATE mass_intentions SET status = 'cancelled' WHERE id = $1`, [m.id]);
    if (e instanceof PayError) return jsonError(e.message);
    throw e;
  }
}
