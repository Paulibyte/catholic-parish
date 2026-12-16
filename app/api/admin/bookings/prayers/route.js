import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { BOOKING_ROLES } from '@/lib/bookings';

export const dynamic = 'force-dynamic';
export async function PATCH(req) {
  const { ctx, error } = await requireMember({ roles: [...BOOKING_ROLES, 'catechist'] });
  if (error) return error;
  const { id, action } = await req.json().catch(() => ({}));
  const sql = { prayed: `status = 'prayed', prayed_at = now()`, archive: `status = 'archived'`, new: `status = 'new', prayed_at = NULL` }[action];
  if (!sql) return jsonError('Unknown action.');
  const r = await one(`UPDATE prayer_requests SET ${sql} WHERE id = $1 AND parish_id = $2 RETURNING id, status`, [Number(id) || 0, ctx.parish.id]);
  return r ? NextResponse.json(r) : jsonError('Not found', 404);
}
