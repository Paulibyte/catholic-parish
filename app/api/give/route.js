import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { initTx, siteUrl } from '@/lib/paystack';
import { parishPaystack, newReference, currentPeriod } from '@/lib/giving';

import { hit, tooMany } from '@/lib/ratelimit';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const { ctx, error } = await requireMember();
  if (error) return error;
  const lim = await hit(`pay:${ctx.user.id}`, 30, 3600);
  if (!lim.ok) return tooMany(lim.retryAfter, 'Too many payment attempts');
  const b = await req.json().catch(() => ({}));
  const fund = await one('SELECT * FROM giving_funds WHERE id = $1 AND parish_id = $2 AND active', [Number(b.fund_id) || 0, ctx.parish.id]);
  if (!fund) return jsonError('Choose what you are giving for.');
  const naira = Math.round(Number(b.amount));
  if (!naira || naira < 100) return jsonError('The smallest amount is ₦100.');
  if (naira > 50_000_000) return jsonError('For very large amounts please contact the parish office.');
  let period = null;
  if (fund.kind !== 'free') {
    period = String(b.period || currentPeriod(fund.kind));
    if (fund.kind === 'yearly' && !/^\d{4}$/.test(period)) return jsonError('Choose the year.');
    if (fund.kind === 'monthly' && !/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) return jsonError('Choose the month.');
  }
  const base = { parish: ctx.parish.id, user: ctx.user.id, fund: fund.id, name: fund.name, kobo: naira * 100, period, donor: ctx.user.name, phone: ctx.user.phone || null, note: String(b.note || '').trim().slice(0, 300) || null };

  if (b.method === 'transfer') {
    const proof = typeof b.proof_path === 'string' && b.proof_path.startsWith(`parish-${ctx.parish.id}/proof/`) ? b.proof_path : null;
    if (!proof && !base.note) return jsonError('Upload a photo of the transfer slip, or type the transfer reference / sender name.');
    const g = await one(`INSERT INTO gifts (parish_id, user_id, fund_id, fund_name, amount_kobo, method, status, period, reference, donor_name, donor_phone, proof_path, note)
      VALUES ($1,$2,$3,$4,$5,'transfer','reported',$6,$7,$8,$9,$10,$11) RETURNING id`,
      [base.parish, base.user, base.fund, base.name, base.kobo, base.period, newReference('TRF'), base.donor, base.phone, proof, base.note]);
    return NextResponse.json({ ok: true, id: g.id });
  }

  const { secret } = await parishPaystack(ctx.parish.id);
  if (!secret) return jsonError('Online giving is not set up for this parish yet. Please use bank transfer.');
  const email = String(b.email || ctx.user.email || '').trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return jsonError('Paystack needs an email address for your receipt.');
  const reference = newReference('PSK');
  const g = await one(`INSERT INTO gifts (parish_id, user_id, fund_id, fund_name, amount_kobo, method, status, period, reference, donor_name, donor_phone, note)
    VALUES ($1,$2,$3,$4,$5,'paystack','pending',$6,$7,$8,$9,$10) RETURNING id`,
    [base.parish, base.user, base.fund, base.name, base.kobo, base.period, reference, base.donor, base.phone, base.note]);
  try {
    const tx = await initTx(secret, {
      email, amountKobo: base.kobo, reference, callbackUrl: `${siteUrl(req)}/app/give/done`,
      metadata: { parish: ctx.parish.name, fund: fund.name, period, member: ctx.user.name, gift_id: g.id },
    });
    return NextResponse.json({ url: tx.authorization_url });
  } catch (e) {
    await one(`UPDATE gifts SET status = 'failed' WHERE id = $1`, [g.id]);
    return jsonError(e.message, 502);
  }
}
