import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { BOOKING_ROLES, hallClash, hallPaid, notifyUser, prettyDate, SLOTS } from '@/lib/bookings';
import { newReference, markPaid, naira } from '@/lib/giving';

import { audit } from '@/lib/audit';

export const dynamic = 'force-dynamic';
const ROLES = [...BOOKING_ROLES, 'finance'];

export async function PATCH(req) {
  const { ctx, error } = await requireMember({ roles: ROLES });
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  const h = await one(`SELECT hb.*, hb.event_date::text AS d, h.name AS hall FROM hall_bookings hb JOIN halls h ON h.id = hb.hall_id WHERE hb.id = $1 AND hb.parish_id = $2`, [Number(b.id) || 0, ctx.parish.id]);
  if (!h) return jsonError('Not found', 404);
  const when = `${prettyDate(h.d)} (${SLOTS[h.slot].split(' (')[0]})`;
  const staff = BOOKING_ROLES.includes(ctx.role) || ctx.user.is_super_admin;

  if (b.action === 'approve' && staff && h.status === 'requested') {
    const price = Math.round(Number(b.price) * 100), deposit = b.deposit === '' || b.deposit == null ? null : Math.round(Number(b.deposit) * 100);
    if (!(price >= 0)) return jsonError('Enter the price for this booking.');
    if (deposit !== null && !(deposit >= 0 && deposit <= price)) return jsonError('The deposit must not be more than the price.');
    const clash = await hallClash(h.hall_id, h.d, h.slot, h.id);
    if (clash) return jsonError(clash);
    const status = price === 0 ? 'confirmed' : 'approved';
    const r = await one(`UPDATE hall_bookings SET status = $2, price_kobo = $3, deposit_kobo = $4, admin_note = $5, decided_by = $6, decided_at = now() WHERE id = $1 RETURNING status`,
      [h.id, status, price, deposit, String(b.note || '').trim().slice(0, 400) || null, ctx.user.id]);
    await audit(ctx, 'hall.approved', { booking: h.id, price_kobo: price, deposit_kobo: deposit }, req);
    await notifyUser(h.parish_id, h.user_id, `Hall booking approved: ${h.hall}`,
      price ? `${when}. Pay ${naira(deposit || price)} in the app to secure the date.` : `${when}. Your date is confirmed.`, '/app/book/mine', `hall-approved:${h.id}`);
    return NextResponse.json(r);
  }
  if (b.action === 'reject' && staff && ['requested', 'approved'].includes(h.status)) {
    const note = String(b.note || '').trim().slice(0, 400) || 'The hall is not available for this request.';
    const r = await one(`UPDATE hall_bookings SET status = 'rejected', admin_note = $2, decided_by = $3, decided_at = now() WHERE id = $1 RETURNING status`, [h.id, note, ctx.user.id]);
    await notifyUser(h.parish_id, h.user_id, `Hall booking not approved: ${h.hall}`, `${when}. ${note}`, '/app/book/mine', `hall-rejected:${h.id}`);
    return NextResponse.json(r);
  }
  if (b.action === 'cancel' && staff && ['requested', 'approved', 'confirmed'].includes(h.status)) {
    const note = String(b.note || '').trim().slice(0, 400) || null;
    const r = await one(`UPDATE hall_bookings SET status = 'cancelled', admin_note = COALESCE($2, admin_note) WHERE id = $1 RETURNING status`, [h.id, note]);
    await audit(ctx, 'hall.cancelled', { booking: h.id, was: h.status, note }, req);
    await notifyUser(h.parish_id, h.user_id, `Hall booking cancelled: ${h.hall}`, `${when}.${note ? ` ${note}` : ''} Contact the parish office about any refund.`, '/app/book/mine', `hall-cancelled:${h.id}`);
    return NextResponse.json(r);
  }
  if (b.action === 'complete' && staff && h.status === 'confirmed') return NextResponse.json(await one(`UPDATE hall_bookings SET status = 'completed' WHERE id = $1 RETURNING status`, [h.id]));
  if (b.action === 'paid' && ['approved', 'confirmed'].includes(h.status)) {
    const kobo = Math.round(Number(b.amount) * 100);
    const balance = Number(h.price_kobo || 0) - (await hallPaid(h.id));
    if (!(kobo >= 100) || kobo > balance) return jsonError(`Enter an amount up to the balance of ${naira(Math.max(0, balance))}.`);
    const g = await one(`INSERT INTO gifts (parish_id, user_id, fund_name, amount_kobo, purpose, purpose_id, method, status, reference, donor_name, donor_phone, note, recorded_by)
      VALUES ($1,$2,$3,$4,'hall',$5,$6,'pending',$7,$8,$9,$10,$11) RETURNING id`,
      [ctx.parish.id, h.user_id, `Hall booking (${h.hall})`, kobo, h.id, ['cash', 'pos', 'cheque', 'transfer'].includes(b.method) ? b.method : 'cash', newReference('REC'), h.contact_name, h.contact_phone, `${h.event_type}, ${prettyDate(h.d)}`, ctx.user.id]);
    const done = await markPaid(g.id, { by: ctx.user.id });
    await audit(ctx, 'hall.paid_at_office', { booking: h.id, amount_kobo: kobo, receipt: done.receipt_no }, req);
    const now = await one('SELECT status FROM hall_bookings WHERE id = $1', [h.id]);
    return NextResponse.json({ status: now.status, receipt_no: done.receipt_no, paid: await hallPaid(h.id) });
  }
  return jsonError('That change is not possible for this booking.');
}
