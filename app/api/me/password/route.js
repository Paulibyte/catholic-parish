import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { one } from '@/lib/db';
import { getCurrent, jsonError, setSessionCookie } from '@/lib/auth';
import { hit, tooMany } from '@/lib/ratelimit';

export const dynamic = 'force-dynamic';
// Change password. Every other phone is signed out; this one stays signed in.
export async function POST(req) {
  const ctx = await getCurrent();
  if (!ctx) return jsonError('Please sign in.', 401);
  const lim = await hit(`pwchange:${ctx.user.id}`, 10, 3600);
  if (!lim.ok) return tooMany(lim.retryAfter);
  const { current, next } = await req.json().catch(() => ({}));
  if (!next || next.length < 6 || next.length > 200) return jsonError('The new password must be at least 6 characters.');
  const u = await one('SELECT password_hash, must_change_password FROM users WHERE id = $1', [ctx.user.id]);
  if (!u.must_change_password && !(await bcrypt.compare(String(current || ''), u.password_hash))) return jsonError('Your current password is not correct.');
  if (await bcrypt.compare(next, u.password_hash)) return jsonError('Choose a password different from the old one.');
  const r = await one(`UPDATE users SET password_hash = $2, must_change_password = FALSE, session_version = session_version + 1 WHERE id = $1 RETURNING session_version`, [ctx.user.id, await bcrypt.hash(next, 10)]);
  return setSessionCookie(NextResponse.json({ ok: true }), { uid: ctx.user.id, pid: ctx.parish?.id || null, sv: r.session_version });
}
