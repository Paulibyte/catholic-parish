import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { audit } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function PATCH(req) {
  const { ctx, error } = await requireMember({ roles: ['admin'] });
  if (error) return error;
  const { userId, role, status, society } = await req.json().catch(() => ({}));
  if (Number(userId) === ctx.user.id && (role && role !== 'admin' || status && status !== 'active'))
    return jsonError('You cannot remove your own admin access.');
  if (role && !['member', 'catechist', 'shop', 'finance', 'priest', 'admin'].includes(role)) return jsonError('Unknown role.');
  if (status && !['active', 'pending', 'blocked'].includes(status)) return jsonError('Unknown status.');
  const row = await one(
    `UPDATE memberships SET role = COALESCE($1, role), status = COALESCE($2, status),
       society = CASE WHEN $3::text IS NULL THEN society ELSE NULLIF($3, '') END
     WHERE user_id = $4 AND parish_id = $5 RETURNING *`,
    [role || null, status || null, society ?? null, userId, ctx.parish.id]
  );
  if (!row) return jsonError('Member not found.', 404);
  await audit(ctx, 'member.update', { user_id: Number(userId), role, status, society }, req);
  return NextResponse.json(row);
}
