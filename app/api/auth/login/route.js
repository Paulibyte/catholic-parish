import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { one, q } from '@/lib/db';
import { jsonError, setSessionCookie } from '@/lib/auth';
import { hit, peek, clear, clientIp, tooMany } from '@/lib/ratelimit';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const { login, password, parish } = await req.json().catch(() => ({}));
  const id = (login || '').trim().toLowerCase();
  if (!id || !password) return jsonError('Enter your email or phone and password.');
  const phone = id.replace(/[^\d+]/g, '');
  // Slow down password guessing: 30 tries per address and 8 wrong passwords per account every 15 minutes.
  const ipHit = await hit(`login-ip:${clientIp(req)}`, 30, 900);
  if (!ipHit.ok) return tooMany(ipHit.retryAfter, 'Too many sign-in attempts');
  const acctKey = `login-fail:${phone || id}`;
  if ((await peek(acctKey, 900)) >= 8) return tooMany(900 - (Math.floor(Date.now() / 1000) % 900), 'Too many wrong passwords for this account');
  const user = await one('SELECT * FROM users WHERE deleted_at IS NULL AND (email = $1 OR ($2 <> \'\' AND phone = $2))', [id, phone]);
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    await hit(acctKey, 8, 900);
    return jsonError('Incorrect login details.', 401);
  }
  await clear(acctKey);

  let m = null;
  if (parish) {
    m = await one('SELECT m.parish_id FROM memberships m JOIN parishes p ON p.id = m.parish_id WHERE m.user_id = $1 AND p.slug = $2', [user.id, parish]);
    if (!m) {
      // Signing in from another parish's page joins that parish.
      const p = await one('SELECT id, join_requires_approval FROM parishes WHERE slug = $1 AND active', [parish]);
      if (p) {
        await q('INSERT INTO memberships (user_id, parish_id, status) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
          [user.id, p.id, p.join_requires_approval ? 'pending' : 'active']);
        m = { parish_id: p.id };
      }
    }
  }
  if (!m) m = await one('SELECT parish_id FROM memberships WHERE user_id = $1 ORDER BY joined_at LIMIT 1', [user.id]);
  await q('UPDATE users SET last_login_at = now() WHERE id = $1', [user.id]);

  const next = user.must_change_password ? '/app/me/password' : m ? '/app' : user.is_super_admin ? '/super' : '/';
  return setSessionCookie(NextResponse.json({ ok: true, next }), { uid: user.id, pid: m?.parish_id || null });
}
