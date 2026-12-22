import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { startPayment, PayError } from '@/lib/payments';

import { hit, tooMany } from '@/lib/ratelimit';

export const dynamic = 'force-dynamic';
export async function POST(req) {
  const { ctx, error } = await requireMember();
  if (error) return error;
  const lim = await hit(`pay:${ctx.user.id}`, 30, 3600);
  if (!lim.ok) return tooMany(lim.retryAfter, 'Too many payment attempts');
  const b = await req.json().catch(() => ({}));
  const p = await one(`SELECT * FROM projects WHERE id = $1 AND parish_id = $2 AND status = 'active'`, [Number(b.project_id) || 0, ctx.parish.id]);
  if (!p) return jsonError('This project is not receiving donations at the moment.');
  const kobo = Math.round(Number(b.amount) * 100);
  if (!(kobo >= 10000)) return jsonError('The smallest donation is \u20A6100.');
  if (kobo > 5e9) return jsonError('For very large donations please contact the parish office.');
  try {
    const r = await startPayment(req, ctx, { purpose: 'project', purposeId: p.id, fundName: `Project: ${p.title}`, amountKobo: kobo, method: b.method, email: b.email, proofPath: b.proof_path, note: b.method === 'transfer' ? b.note : null, callbackPath: '/app/projects/done' });
    await one('UPDATE gifts SET anonymous = $2, message = $3 WHERE id = $1', [r.giftId, Boolean(b.anonymous), String(b.message || '').trim().slice(0, 140) || null]);
    return NextResponse.json(r);
  } catch (e) { if (e instanceof PayError) return jsonError(e.message); throw e; }
}
