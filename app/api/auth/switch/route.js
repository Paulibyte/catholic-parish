import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { getCurrent, jsonError, setSessionCookie } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const ctx = await getCurrent();
  if (!ctx) return jsonError('Please sign in.', 401);
  const { parishId } = await req.json().catch(() => ({}));
  const ok = ctx.user.is_super_admin
    ? await one('SELECT id FROM parishes WHERE id = $1', [parishId])
    : await one('SELECT parish_id FROM memberships WHERE user_id = $1 AND parish_id = $2', [ctx.user.id, parishId]);
  if (!ok) return jsonError('Not a member of that parish.', 403);
  return setSessionCookie(NextResponse.json({ ok: true }), { uid: ctx.user.id, pid: Number(parishId) });
}
