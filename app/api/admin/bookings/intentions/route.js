import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { BOOKING_ROLES, WEEKDAYS, weekdayOf } from '@/lib/bookings';
import { newReference, markPaid } from '@/lib/giving';

import { audit } from '@/lib/audit';

export const dynamic = 'force-dynamic';
const ROLES = [...BOOKING_ROLES, 'finance'];

async function cashPayment(ctx, m, kobo, method) {
  const g = await one(`INSERT INTO gifts (parish_id, user_id, fund_name, amount_kobo, purpose, purpose_id, method, status, reference, donor_name, donor_phone, note, recorded_by)
    VALUES ($1,$2,$3,$4,'intention',$5,$6,'pending',$7,$8,$9,$10,$11) RETURNING id`,
    [ctx.parish.id, m.user_id, `Mass intention (${m.type_name})`, kobo, m.id, method, newReference('REC'), m.requested_by, m.phone, m.intention.slice(0, 200), ctx.user.id]);
  return markPaid(g.id, { by: ctx.user.id });
}

// Book an intention at the office (paid in cash/POS there).
export async function POST(req) {
  const { ctx, error } = await requireMember({ roles: ROLES });
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  const type = await one('SELECT * FROM intention_types WHERE id = $1 AND parish_id = $2', [Number(b.type_id) || 0, ctx.parish.id]);
  if (!type) return jsonError('Choose the kind of intention.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date || '')) return jsonError('Choose the date.');
  const mass = await one('SELECT * FROM mass_times WHERE parish_id = $1 AND weekday = $2 AND time = $3', [ctx.parish.id, weekdayOf(b.date), b.time || '']);
  if (!mass) return jsonError(`There is no Mass at that time on ${WEEKDAYS[weekdayOf(b.date)]}s.`);
  const intention = String(b.intention || '').trim().slice(0, 300);
  const by = String(b.requested_by || '').trim().slice(0, 120);
  if (!intention || !by) return jsonError('Enter the intention and who requested it.');
  const kobo = Math.round(Number(b.amount || 0) * 100);
  if (!(kobo >= 0)) return jsonError('Check the amount.');
  const m = await one(`INSERT INTO mass_intentions (parish_id, type_id, type_name, mass_date, mass_time, mass_label, intention, requested_by, phone, amount_kobo, status, recorded_by)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
    [ctx.parish.id, type.id, type.name, b.date, mass.time, mass.label, intention, by, String(b.phone || '').trim().slice(0, 30) || null, kobo, kobo ? 'unpaid' : 'booked', ctx.user.id]);
  let receipt = null;
  if (kobo) receipt = (await cashPayment(ctx, m, kobo, ['cash', 'pos', 'transfer'].includes(b.method) ? b.method : 'cash')).receipt_no;
  return NextResponse.json({ id: m.id, receipt_no: receipt });
}

export async function PATCH(req) {
  const { ctx, error } = await requireMember({ roles: ROLES });
  if (error) return error;
  const { id, action, method } = await req.json().catch(() => ({}));
  const m = await one('SELECT * FROM mass_intentions WHERE id = $1 AND parish_id = $2', [Number(id) || 0, ctx.parish.id]);
  if (!m) return jsonError('Not found', 404);
  if (action === 'read' && m.status === 'booked') return NextResponse.json(await one(`UPDATE mass_intentions SET status = 'read' WHERE id = $1 RETURNING status`, [m.id]));
  if (action === 'unread' && m.status === 'read') return NextResponse.json(await one(`UPDATE mass_intentions SET status = 'booked' WHERE id = $1 RETURNING status`, [m.id]));
  if (action === 'cancel' && m.status !== 'cancelled') await audit(ctx, 'intention.cancelled', { id: m.id, was: m.status, amount_kobo: Number(m.amount_kobo) }, req);
  if (action === 'cancel' && m.status !== 'cancelled') return NextResponse.json(await one(`UPDATE mass_intentions SET status = 'cancelled' WHERE id = $1 RETURNING status`, [m.id]));
  if (action === 'paid' && m.status === 'unpaid') {
    const g = await cashPayment(ctx, m, Number(m.amount_kobo), ['cash', 'pos'].includes(method) ? method : 'cash');
    return NextResponse.json({ status: 'booked', receipt_no: g.receipt_no });
  }
  return jsonError('That change is not possible for this intention.');
}
