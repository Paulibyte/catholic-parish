import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { requireMember } from '@/lib/auth';

import { audit } from '@/lib/audit';

export const dynamic = 'force-dynamic';
// Shop settings: admin and finance (not the shop role, since they include where the money goes).
export async function PUT(req) {
  const { ctx, error } = await requireMember({ roles: ['admin', 'finance'] });
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  const acc = b.account_id ? await one('SELECT id FROM parish_accounts WHERE id = $1 AND parish_id = $2 AND active', [Number(b.account_id), ctx.parish.id]) : null;
  const fee = Math.round(Number(b.delivery_fee || 0) * 100);
  const s = {
    on: b.on !== false, pay_at_office: b.pay_at_office !== false, delivery_on: Boolean(b.delivery_on),
    delivery_fee_kobo: fee >= 0 && fee < 1e9 ? fee : 0,
    delivery_note: String(b.delivery_note || '').slice(0, 200), pickup_note: String(b.pickup_note || '').slice(0, 200),
    unpaid_hours: Math.min(168, Math.max(1, Math.round(Number(b.unpaid_hours) || 24))), account_id: acc?.id || null,
  };
  await one('UPDATE parishes SET shop_settings = $2 WHERE id = $1', [ctx.parish.id, s]);
  await audit(ctx, 'shop.settings', s, req);
  return NextResponse.json(s);
}
