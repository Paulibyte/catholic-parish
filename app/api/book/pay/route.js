// Pay (or try again to pay) for an existing booking: an unpaid Mass intention, or an approved hall booking.
import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { hallPaid, prettyDate, prettyTime, massStart } from '@/lib/bookings';
import { startPayment, PayError } from '@/lib/payments';

import { hit, tooMany } from '@/lib/ratelimit';

export const dynamic = 'force-dynamic';
export async function POST(req) {
  const { ctx, error } = await requireMember();
  if (error) return error;
  const lim = await hit(`pay:${ctx.user.id}`, 30, 3600);
  if (!lim.ok) return tooMany(lim.retryAfter, 'Too many payment attempts');
  const b = await req.json().catch(() => ({}));
  const id = Number(b.id) || 0;
  try {
    if (b.kind === 'intention') {
      const m = await one(`SELECT *, mass_date::text AS d FROM mass_intentions WHERE id = $1 AND user_id = $2 AND parish_id = $3`, [id, ctx.user.id, ctx.parish.id]);
      if (!m || m.status !== 'unpaid') return jsonError('This intention does not need payment.');
      if (massStart(m.d, m.mass_time) < Date.now()) return jsonError('That Mass has passed. Please book a new intention.');
      const p = await startPayment(req, ctx, { purpose: 'intention', purposeId: m.id, fundName: `Mass intention (${m.type_name})`, amountKobo: Number(m.amount_kobo), method: b.method, email: b.email, proofPath: b.proof_path,
        note: b.method === 'transfer' ? b.note : `${prettyDate(m.d)} ${prettyTime(m.mass_time)}: ${m.intention}` });
      if (p.reported) await one(`UPDATE mass_intentions SET status = 'awaiting' WHERE id = $1`, [m.id]);
      return NextResponse.json(p);
    }
    if (b.kind === 'hall') {
      const h = await one(`SELECT hb.*, hb.event_date::text AS d, h.name AS hall FROM hall_bookings hb JOIN halls h ON h.id = hb.hall_id WHERE hb.id = $1 AND hb.user_id = $2 AND hb.parish_id = $3`, [id, ctx.user.id, ctx.parish.id]);
      if (!h || !['approved', 'confirmed'].includes(h.status)) return jsonError('This booking is not ready for payment.');
      const balance = Number(h.price_kobo || 0) - (await hallPaid(h.id));
      const amount = Math.round(Number(b.amount) * 100);
      if (balance <= 0) return jsonError('This booking is fully paid.');
      if (!(amount >= 100) || amount > balance) return jsonError(`Enter an amount up to the balance of ₦${(balance / 100).toLocaleString()}.`);
      if (h.status === 'approved' && h.deposit_kobo && amount < Math.min(Number(h.deposit_kobo), balance)) return jsonError(`The first payment must be at least the deposit of ₦${(Number(h.deposit_kobo) / 100).toLocaleString()}.`);
      const p = await startPayment(req, ctx, { purpose: 'hall', purposeId: h.id, fundName: `Hall booking (${h.hall})`, amountKobo: amount, method: b.method, email: b.email, proofPath: b.proof_path,
        note: b.method === 'transfer' ? b.note : `${h.event_type}, ${prettyDate(h.d)}` });
      return NextResponse.json(p);
    }
  } catch (e) { if (e instanceof PayError) return jsonError(e.message); throw e; }
  return jsonError('Unknown booking.');
}
