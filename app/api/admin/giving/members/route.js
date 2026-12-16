import { NextResponse } from 'next/server';
import { q } from '@/lib/db';
import { requireMember } from '@/lib/auth';
import { FINANCE_ROLES } from '@/lib/giving';

export const dynamic = 'force-dynamic';
export async function GET(req) {
  const { ctx, error } = await requireMember({ roles: FINANCE_ROLES });
  if (error) return error;
  const term = `%${(new URL(req.url).searchParams.get('q') || '').trim()}%`;
  const rows = await q(`SELECT u.id, u.name, u.phone FROM users u JOIN memberships m ON m.user_id = u.id AND m.parish_id = $1
    WHERE m.status = 'active' AND (u.name ILIKE $2 OR COALESCE(u.phone,'') ILIKE $2) ORDER BY u.name LIMIT 15`, [ctx.parish.id, term]);
  return NextResponse.json(rows);
}
