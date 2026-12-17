import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { SHOP_ROLES } from '@/lib/shop';

export const dynamic = 'force-dynamic';
export async function POST(req) {
  const { ctx, error } = await requireMember({ roles: SHOP_ROLES });
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  const name = String(b.name || '').trim().slice(0, 60);
  if (!name) return jsonError('Give the category a name.');
  const vals = [name, String(b.icon || '').trim().slice(0, 4) || null, Number(b.sort_order) || 100];
  const r = b.id
    ? await one('UPDATE shop_categories SET name=$1, icon=$2, sort_order=$3 WHERE id=$4 AND parish_id=$5 RETURNING id', [...vals, b.id, ctx.parish.id])
    : await one('INSERT INTO shop_categories (name, icon, sort_order, parish_id) VALUES ($1,$2,$3,$4) RETURNING id', [...vals, ctx.parish.id]);
  return r ? NextResponse.json(r) : jsonError('Not found', 404);
}
export async function DELETE(req) {
  const { ctx, error } = await requireMember({ roles: SHOP_ROLES });
  if (error) return error;
  await one('DELETE FROM shop_categories WHERE id = $1 AND parish_id = $2', [Number(new URL(req.url).searchParams.get('id')), ctx.parish.id]);
  return NextResponse.json({ ok: true });
}
