import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// Register this phone/browser for notifications. kind: 'webpush' {token: endpoint, keys} | 'fcm' {token}
export async function POST(req) {
  const { ctx, error } = await requireMember();
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  const token = String(b.token || '');
  if (!['webpush', 'fcm'].includes(b.kind) || token.length < 20 || token.length > 2000) return jsonError('Invalid device.');
  if (b.kind === 'webpush' && (!/^https:\/\//.test(token) || !b.keys?.p256dh || !b.keys?.auth)) return jsonError('Invalid subscription.');
  await one(
    `INSERT INTO push_devices (user_id, parish_id, kind, token, keys, user_agent) VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT (token) DO UPDATE SET user_id = $1, parish_id = $2, keys = $5, user_agent = $6`,
    [ctx.user.id, ctx.parish.id, b.kind, token, b.keys ? JSON.stringify({ p256dh: b.keys.p256dh, auth: b.keys.auth }) : null, (req.headers.get('user-agent') || '').slice(0, 300)]
  );
  return NextResponse.json({ ok: true });
}

export async function DELETE(req) {
  const { ctx, error } = await requireMember();
  if (error) return error;
  const { token } = await req.json().catch(() => ({}));
  await one('DELETE FROM push_devices WHERE token = $1 AND user_id = $2', [String(token || ''), ctx.user.id]);
  return NextResponse.json({ ok: true });
}
