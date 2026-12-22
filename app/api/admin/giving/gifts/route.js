import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { FINANCE_ROLES, markPaid, verifyGift, newReference, naira } from '@/lib/giving';
import { createNotification } from '@/lib/push';
import { kickJobs } from '@/lib/jobs';

import { audit } from '@/lib/audit';

export const dynamic = 'force-dynamic';

// Record a payment made at the office (cash, POS, cheque, or a transfer the member did not report).
export async function POST(req) {
  const { ctx, error } = await requireMember({ roles: FINANCE_ROLES });
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  const fund = await one('SELECT * FROM giving_funds WHERE id = $1 AND parish_id = $2', [Number(b.fund_id) || 0, ctx.parish.id]);
  if (!fund) return jsonError('Choose the fund.');
  const kobo = Math.round(Number(b.amount) * 100);
  if (!(kobo >= 100)) return jsonError('Enter the amount.');
  if (!['cash', 'pos', 'cheque', 'transfer'].includes(b.method)) return jsonError('Choose how it was paid.');
  let member = null;
  if (b.user_id) {
    member = await one(`SELECT u.id, u.name, u.phone FROM users u JOIN memberships m ON m.user_id = u.id AND m.parish_id = $2 WHERE u.id = $1`, [b.user_id, ctx.parish.id]);
    if (!member) return jsonError('Member not found in this parish.');
  }
  const donor = member?.name || String(b.donor_name || '').trim().slice(0, 120);
  if (!donor) return jsonError('Choose a member or type the giver’s name.');
  const period = fund.kind === 'yearly' ? String(b.period || '').slice(0, 4) : fund.kind === 'monthly' ? String(b.period || '').slice(0, 7) : null;
  if (fund.kind !== 'free' && !period) return jsonError('Choose the year or month this payment is for.');
  const paidAt = /^\d{4}-\d{2}-\d{2}$/.test(b.paid_on || '') ? `${b.paid_on}T12:00:00+01:00` : null;
  const g = await one(`INSERT INTO gifts (parish_id, user_id, fund_id, fund_name, amount_kobo, method, status, period, reference, donor_name, donor_phone, note, recorded_by)
    VALUES ($1,$2,$3,$4,$5,$6,'pending',$7,$8,$9,$10,$11,$12) RETURNING id`,
    [ctx.parish.id, member?.id || null, fund.id, fund.name, kobo, b.method, period, newReference('REC'), donor, member?.phone || String(b.donor_phone || '').trim().slice(0, 30) || null, String(b.note || '').trim().slice(0, 300) || null, ctx.user.id]);
  const done = await markPaid(g.id, { by: ctx.user.id, paidAt });
  await audit(ctx, 'gift.recorded', { gift_id: done.id, receipt: done.receipt_no, amount_kobo: kobo, method: b.method, fund: fund.name, donor }, req);
  return NextResponse.json({ id: done.id, receipt_no: done.receipt_no });
}

// Confirm or reject a reported transfer; re-check an online payment with Paystack.
export async function PATCH(req) {
  const { ctx, error } = await requireMember({ roles: FINANCE_ROLES });
  if (error) return error;
  const { id, action, reason } = await req.json().catch(() => ({}));
  const g = await one('SELECT * FROM gifts WHERE id = $1 AND parish_id = $2', [Number(id) || 0, ctx.parish.id]);
  if (!g) return jsonError('Not found', 404);
  if (action === 'recheck' && g.method === 'paystack') {
    try { return NextResponse.json(await verifyGift(g.reference)); } catch (e) { return jsonError(e.message, 502); }
  }
  if (g.status !== 'reported') return jsonError('Only payments awaiting confirmation can be confirmed or rejected.');
  if (action === 'confirm') { const d = await markPaid(g.id, { by: ctx.user.id }); await audit(ctx, 'gift.confirmed', { gift_id: g.id, receipt: d.receipt_no, amount_kobo: Number(g.amount_kobo), donor: g.donor_name }, req); return NextResponse.json(d); }
  if (action === 'reject') {
    const why = String(reason || '').trim().slice(0, 200) || 'We could not find this transfer in the parish account.';
    const r = await one(`UPDATE gifts SET status = 'rejected', reject_reason = $2, confirmed_by = $3 WHERE id = $1 RETURNING *`, [g.id, why, ctx.user.id]);
    if (g.purpose === 'shop') { const { afterShopRejected } = await import('@/lib/shop'); await afterShopRejected(g); }
    else if (g.purpose && g.purpose !== 'project') { const { afterBookingRejected } = await import('@/lib/bookings'); await afterBookingRejected(g); }
    if (g.user_id) await createNotification({ parishId: g.parish_id, userId: g.user_id, topic: 'general', title: `Payment not confirmed: ${naira(g.amount_kobo)}`, body: `${g.fund_name}: ${why} Please contact the parish office.`, url: g.purpose === 'shop' ? `/app/shop/orders/${g.purpose_id}` : g.purpose === 'project' ? `/app/projects/${g.purpose_id}` : g.purpose ? '/app/book/mine' : '/app/give', ref: `gift-rej:${g.id}` }).then(() => kickJobs()).catch(() => {});
    await audit(ctx, 'gift.rejected', { gift_id: g.id, amount_kobo: Number(g.amount_kobo), reason: why }, req);
    return NextResponse.json(r);
  }
  return jsonError('Unknown action.');
}
