// A member forgot their password: the Parish Admin gives them a temporary one (shown once), and they must change it at next sign-in.
import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { audit } from '@/lib/audit';
import { hit, tooMany } from '@/lib/ratelimit';

export const dynamic = 'force-dynamic';
const WORDS = ['grace', 'faith', 'hope', 'peace', 'light', 'mercy', 'joy', 'psalm', 'amen', 'dove', 'cross', 'saint', 'angel', 'glory', 'bread', 'lamb'];

export async function POST(req) {
  const { ctx, error } = await requireMember({ roles: ['admin'] });
  if (error) return error;
  const lim = await hit(`reset:${ctx.user.id}`, 30, 3600);
  if (!lim.ok) return tooMany(lim.retryAfter, 'Too many password resets');
  const { userId } = await req.json().catch(() => ({}));
  const u = await one(`SELECT u.id, u.is_super_admin FROM users u JOIN memberships m ON m.user_id = u.id AND m.parish_id = $2 WHERE u.id = $1 AND u.deleted_at IS NULL`, [Number(userId) || 0, ctx.parish.id]);
  if (!u) return jsonError('Member not found.', 404);
  if (u.id === ctx.user.id) return jsonError('Change your own password from the Me page.');
  if (u.is_super_admin && !ctx.user.is_super_admin) return jsonError('This account can only be reset by the platform owner.');
  const pick = () => WORDS[crypto.randomInt(WORDS.length)];
  const password = `${pick()}-${crypto.randomInt(1000, 9999)}-${pick()}`;
  await one(`UPDATE users SET password_hash = $2, must_change_password = TRUE, session_version = session_version + 1 WHERE id = $1`, [u.id, await bcrypt.hash(password, 10)]);
  await one('DELETE FROM push_devices WHERE user_id = $1', [u.id]);
  await audit(ctx, 'member.password_reset', { user_id: u.id }, req);
  return NextResponse.json({ password });
}
