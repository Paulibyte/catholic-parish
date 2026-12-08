import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { initialize, siteUrl } from '@/lib/paystack';
import { getSetting } from '@/lib/settings';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const { ctx, error } = await requireMember();
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  const naira = Math.round(Number(b.amount));
  if (!naira || naira < 100) return jsonError('The smallest gift is ₦100.');
  if (naira > 10_000_000) return jsonError('For large gifts please use bank transfer.');
  const amountKobo = naira * 100;
  const note = String(b.note || '').trim().slice(0, 300) || null;

  if (b.method === 'transfer') {
    const s = await getSetting('support');
    if (!s.account_number) return jsonError('Bank details have not been added yet.');
    const reference = `TRF-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    await one(`INSERT INTO donations (user_id, parish_id, amount_kobo, method, status, reference, donor_name, note)
               VALUES ($1,$2,$3,'transfer','reported',$4,$5,$6)`,
      [ctx.user.id, ctx.parish.id, amountKobo, reference, ctx.user.name, note]);
    return NextResponse.json({ ok: true, reference });
  }

  const email = String(b.email || ctx.user.email || '').trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return jsonError('Paystack needs an email address for your receipt.');
  const reference = `PCD-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  await one(`INSERT INTO donations (user_id, parish_id, amount_kobo, method, status, reference, donor_name, note)
             VALUES ($1,$2,$3,'paystack','pending',$4,$5,$6)`,
    [ctx.user.id, ctx.parish.id, amountKobo, reference, ctx.user.name, note]);
  try {
    const tx = await initialize({
      email, amountKobo, reference, callbackUrl: `${siteUrl(req)}/app/support/thanks`,
      metadata: { purpose: 'App support donation', donor: ctx.user.name, parish: ctx.parish.name },
    });
    return NextResponse.json({ url: tx.authorization_url });
  } catch (e) {
    await one(`UPDATE donations SET status = 'failed' WHERE reference = $1`, [reference]);
    return jsonError(e.message, 502);
  }
}
