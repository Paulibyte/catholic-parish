import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { getCurrent, jsonError, setSessionCookie } from '@/lib/auth';

export const dynamic = 'force-dynamic';
// Lost phone? Sign out everywhere except here.
export async function POST() {
  const ctx = await getCurrent();
  if (!ctx) return jsonError('Please sign in.', 401);
  const r = await one('UPDATE users SET session_version = session_version + 1 WHERE id = $1 RETURNING session_version', [ctx.user.id]);
  await one('DELETE FROM push_devices WHERE user_id = $1', [ctx.user.id]);
  return setSessionCookie(NextResponse.json({ ok: true }), { uid: ctx.user.id, pid: ctx.parish?.id || null, sv: r.session_version });
}
