import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { PROJECT_MONEY } from '@/lib/projects';
import { newReference, markPaid } from '@/lib/giving';

import { audit } from '@/lib/audit';

export const dynamic = 'force-dynamic';
// Donations received at the office, special collections at Mass, launching/bazaar proceeds...
export async function POST(req) {
  const { ctx, error } = await requireMember({ roles: PROJECT_MONEY });
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  const p = await one('SELECT * FROM projects WHERE id = $1 AND parish_id = $2', [Number(b.project_id) || 0, ctx.parish.id]);
  if (!p) return jsonError('Not found', 404);
  const kobo = Math.round(Number(b.amount) * 100);
  if (!(kobo >= 100) || kobo > 1e13) return jsonError('Enter the amount.');
  let member = null;
  if (b.user_id) {
    member = await one(`SELECT u.id, u.name, u.phone FROM users u JOIN memberships m ON m.user_id = u.id AND m.parish_id = $2 WHERE u.id = $1`, [b.user_id, ctx.parish.id]);
    if (!member) return jsonError('Member not found in this parish.');
  }
  const name = member?.name || String(b.donor_name || '').trim().slice(0, 120);
  if (!name) return jsonError('Choose a member or type the name (e.g. "Second collection, 3rd Sunday").');
  const paidAt = /^\d{4}-\d{2}-\d{2}$/.test(b.paid_on || '') ? `${b.paid_on}T12:00:00+01:00` : null;
  const g = await one(`INSERT INTO gifts (parish_id, user_id, fund_name, amount_kobo, purpose, purpose_id, method, status, reference, donor_name, donor_phone, note, anonymous, message, recorded_by)
    VALUES ($1,$2,$3,$4,'project',$5,$6,'pending',$7,$8,$9,$10,$11,$12,$13) RETURNING id`,
    [ctx.parish.id, member?.id || null, `Project: ${p.title}`, kobo, p.id, ['cash', 'pos', 'cheque', 'transfer'].includes(b.method) ? b.method : 'cash', newReference('REC'), name,
      member?.phone || String(b.donor_phone || '').trim().slice(0, 30) || null, String(b.note || '').trim().slice(0, 200) || null, Boolean(b.anonymous), String(b.message || '').trim().slice(0, 140) || null, ctx.user.id]);
  const done = await markPaid(g.id, { by: ctx.user.id, paidAt });
  await audit(ctx, 'project.donation_recorded', { project: p.id, amount_kobo: kobo, donor: name, receipt: done.receipt_no }, req);
  return NextResponse.json({ id: done.id, receipt_no: done.receipt_no });
}
