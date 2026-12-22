import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { encrypt } from '@/lib/secret';

import { audit } from '@/lib/audit';

export const dynamic = 'force-dynamic';

// Parish Paystack keys and receipt prefix (parish admin only).
export async function PUT(req) {
  const { ctx, error } = await requireMember({ roles: ['admin'] });
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  if (b.clear) { await one('UPDATE parishes SET paystack_public = NULL, paystack_secret_enc = NULL WHERE id = $1', [ctx.parish.id]); await audit(ctx, 'paystack.keys_removed', {}, req); return NextResponse.json({ ok: true }); }
  const pub = String(b.public_key || '').trim(), sec = String(b.secret_key || '').trim();
  if (pub && !/^pk_(test|live)_\w+$/.test(pub)) return jsonError('Public key should start with pk_live_ or pk_test_.');
  if (sec && !/^sk_(test|live)_\w+$/.test(sec)) return jsonError('Secret key should start with sk_live_ or sk_test_.');
  if (pub && sec && pub.split('_')[1] !== sec.split('_')[1]) return jsonError('Use both live keys or both test keys.');
  const prefix = b.receipt_prefix === undefined ? undefined : String(b.receipt_prefix).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || null;
  await one(`UPDATE parishes SET paystack_public = COALESCE($2, paystack_public), paystack_secret_enc = COALESCE($3, paystack_secret_enc),
             receipt_prefix = CASE WHEN $4::boolean THEN $5 ELSE receipt_prefix END WHERE id = $1`,
    [ctx.parish.id, pub || null, sec ? encrypt(sec) : null, prefix !== undefined, prefix ?? null]);
  await audit(ctx, 'paystack.keys_saved', { public_key: pub || undefined, secret_changed: Boolean(sec), receipt_prefix: prefix }, req);
  return NextResponse.json({ ok: true });
}
