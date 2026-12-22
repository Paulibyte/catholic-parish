// Delete my account (Nigeria Data Protection Act: the right to erasure).
// Personal details, preferences, devices, chats and prayer requests are removed. Records of money paid
// stay as the parish's financial records, under the name given at the time.
import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { one, tx } from '@/lib/db';
import { getCurrent, jsonError } from '@/lib/auth';
import { COOKIE } from '@/lib/session';
import { audit } from '@/lib/audit';

export const dynamic = 'force-dynamic';
export async function POST(req) {
  const ctx = await getCurrent();
  if (!ctx) return jsonError('Please sign in.', 401);
  if (ctx.user.is_super_admin) return jsonError('The platform owner account cannot be deleted here.');
  const { password, confirm } = await req.json().catch(() => ({}));
  if (confirm !== 'DELETE') return jsonError('Type DELETE to confirm.');
  const u = await one('SELECT password_hash FROM users WHERE id = $1', [ctx.user.id]);
  if (!(await bcrypt.compare(String(password || ''), u.password_hash))) return jsonError('Your password is not correct.');
  const admins = await one(`SELECT COUNT(*)::int AS n FROM memberships WHERE parish_id = $1 AND role = 'admin' AND status = 'active' AND user_id <> $2`, [ctx.parish?.id || 0, ctx.user.id]);
  if (ctx.role === 'admin' && !admins.n) return jsonError('You are the only Parish Admin. Make someone else Parish Admin first.');
  await tx(async (t) => {
    const id = ctx.user.id;
    await t.q('DELETE FROM chat_conversations WHERE member_id = $1', [id]);
    await t.q('DELETE FROM prayer_requests WHERE user_id = $1', [id]);
    await t.q('DELETE FROM push_devices WHERE user_id = $1', [id]);
    await t.q('DELETE FROM user_prefs WHERE user_id = $1', [id]);
    await t.q('DELETE FROM notifications WHERE user_id = $1', [id]);
    await t.q(`UPDATE project_pledges SET status = 'cancelled', phone = NULL WHERE user_id = $1 AND status = 'open'`, [id]);
    await t.q('DELETE FROM chat_topic_handlers WHERE user_id = $1', [id]);
    await t.q('DELETE FROM memberships WHERE user_id = $1', [id]);
    await t.q(`UPDATE users SET name = 'Former member', email = 'deleted-' || id || '@removed.invalid', phone = NULL, password_hash = $2, deleted_at = now(), session_version = session_version + 1 WHERE id = $1`,
      [id, await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10)]);
  });
  await audit({ parish: ctx.parish, user: ctx.user }, 'account.deleted', { user_id: ctx.user.id }, req);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, '', { path: '/', maxAge: 0 });
  return res;
}
