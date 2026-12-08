import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { one, q } from '@/lib/db';
import { jsonError, setSessionCookie } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const { name, email, phone, password, parish } = await req.json().catch(() => ({}));
  const em = (email || '').trim().toLowerCase() || null;
  const ph = (phone || '').replace(/[^\d+]/g, '') || null;
  if (!name?.trim()) return jsonError('Please enter your name.');
  if (!em && !ph) return jsonError('Enter an email address or a phone number.');
  if (!password || password.length < 6) return jsonError('Password must be at least 6 characters.');

  const p = await one('SELECT id, join_requires_approval FROM parishes WHERE slug = $1 AND active', [parish]);
  if (!p) return jsonError('Parish not found.');

  const exists = await one('SELECT id FROM users WHERE ($1::text IS NOT NULL AND email = $1) OR ($2::text IS NOT NULL AND phone = $2)', [em, ph]);
  if (exists) return jsonError('An account with this email or phone already exists. Please sign in instead.');

  const user = await one(
    'INSERT INTO users (name, email, phone, password_hash) VALUES ($1, $2, $3, $4) RETURNING id',
    [name.trim(), em, ph, await bcrypt.hash(password, 10)]
  );
  const status = p.join_requires_approval ? 'pending' : 'active';
  await q('INSERT INTO memberships (user_id, parish_id, status) VALUES ($1, $2, $3)', [user.id, p.id, status]);
  return setSessionCookie(NextResponse.json({ ok: true, status }), { uid: user.id, pid: p.id });
}
