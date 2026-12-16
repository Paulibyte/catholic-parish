import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { FINANCE_ROLES } from '@/lib/giving';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const { ctx, error } = await requireMember({ roles: FINANCE_ROLES });
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  const name = String(b.name || '').trim().slice(0, 80);
  if (!name) return jsonError('Give the fund a name.');
  const kind = ['free', 'yearly', 'monthly'].includes(b.kind) ? b.kind : 'free';
  const amount = b.amount ? Math.round(Number(b.amount) * 100) : null;
  if (amount !== null && (!(amount > 0) || amount > 5e9)) return jsonError('Check the amount.');
  const acc = b.account_id ? await one('SELECT id FROM parish_accounts WHERE id = $1 AND parish_id = $2 AND active', [b.account_id, ctx.parish.id]) : null;
  const vals = [name, kind, amount, String(b.description || '').trim().slice(0, 300) || null, acc?.id || null, b.active !== false, Number(b.sort_order) || 100];
  const row = b.id
    ? await one('UPDATE giving_funds SET name=$1, kind=$2, amount_kobo=$3, description=$4, account_id=$5, active=$6, sort_order=$7 WHERE id=$8 AND parish_id=$9 RETURNING id', [...vals, b.id, ctx.parish.id])
    : await one('INSERT INTO giving_funds (name, kind, amount_kobo, description, account_id, active, sort_order, parish_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id', [...vals, ctx.parish.id]);
  return row ? NextResponse.json(row) : jsonError('Not found', 404);
}
