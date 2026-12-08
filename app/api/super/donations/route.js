import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireSuper } from '@/lib/auth';
import { verifyAndRecord } from '@/lib/paystack';

export const dynamic = 'force-dynamic';

// Confirm or reject a reported bank transfer, or re-check a pending Paystack payment.
export async function PATCH(req) {
  const { error } = await requireSuper();
  if (error) return error;
  const { id, action } = await req.json().catch(() => ({}));
  const d = await one('SELECT * FROM donations WHERE id = $1', [id]);
  if (!d) return jsonError('Not found', 404);
  if (action === 'recheck' && d.method === 'paystack') {
    try { return NextResponse.json(await verifyAndRecord(d.reference)); } catch (e) { return jsonError(e.message, 502); }
  }
  if (d.method !== 'transfer' || !['confirm', 'reject'].includes(action)) return jsonError('Not allowed.');
  const row = await one(
    `UPDATE donations SET status = $1, paid_at = CASE WHEN $1 = 'confirmed' THEN now() ELSE NULL END WHERE id = $2 RETURNING *`,
    [action === 'confirm' ? 'confirmed' : 'rejected', id]
  );
  return NextResponse.json(row);
}
