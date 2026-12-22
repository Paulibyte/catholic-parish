import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { FINANCE_ROLES } from '@/lib/giving';

import { audit } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const { ctx, error } = await requireMember({ roles: FINANCE_ROLES });
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  const num = String(b.account_number || '').replace(/\s/g, '');
  if (!/^\d{10}$/.test(num)) return jsonError('Account number should be 10 digits.');
  if (!String(b.bank_name || '').trim() || !String(b.account_name || '').trim()) return jsonError('Enter the bank and the account name.');
  const vals = [String(b.bank_name).trim().slice(0, 80), num, String(b.account_name).trim().slice(0, 120), String(b.note || '').trim().slice(0, 120) || null];
  const row = b.id
    ? await one('UPDATE parish_accounts SET bank_name=$1, account_number=$2, account_name=$3, note=$4 WHERE id=$5 AND parish_id=$6 RETURNING id', [...vals, b.id, ctx.parish.id])
    : await one('INSERT INTO parish_accounts (bank_name, account_number, account_name, note, parish_id) VALUES ($1,$2,$3,$4,$5) RETURNING id', [...vals, ctx.parish.id]);
  if (row) await audit(ctx, b.id ? 'account.updated' : 'account.added', { id: row.id, bank: vals[0], number: vals[1] }, req);
  return row ? NextResponse.json(row) : jsonError('Not found', 404);
}

export async function DELETE(req) {
  const { ctx, error } = await requireMember({ roles: FINANCE_ROLES });
  if (error) return error;
  const id = Number(new URL(req.url).searchParams.get('id'));
  await one('UPDATE parish_accounts SET active = FALSE WHERE id = $1 AND parish_id = $2', [id, ctx.parish.id]);
  await audit(ctx, 'account.removed', { id }, req);
  await one('UPDATE giving_funds SET account_id = NULL WHERE account_id = $1 AND parish_id = $2', [id, ctx.parish.id]);
  return NextResponse.json({ ok: true });
}
