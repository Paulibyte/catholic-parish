import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { SHOP_ROLES } from '@/lib/shop';

export const dynamic = 'force-dynamic';
export async function POST(req) {
  const { ctx, error } = await requireMember({ roles: SHOP_ROLES });
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  const name = String(b.name || '').trim().slice(0, 120);
  if (!name) return jsonError('Give the item a name.');
  const price = Math.round(Number(b.price) * 100);
  if (!(price >= 0 && price < 1e11)) return jsonError('Enter the price.');
  const stock = b.stock === '' || b.stock == null ? null : Math.round(Number(b.stock));
  if (stock !== null && !(stock >= 0 && stock < 1e6)) return jsonError('Check the number in stock.');
  const cat = b.category_id ? await one('SELECT id FROM shop_categories WHERE id = $1 AND parish_id = $2', [b.category_id, ctx.parish.id]) : null;
  const variants = (Array.isArray(b.variants) ? b.variants : String(b.variants || '').split(',')).map((v) => String(v).trim().slice(0, 40)).filter(Boolean).slice(0, 20);
  const own = (p) => typeof p === 'string' && p.startsWith(`parish-${ctx.parish.id}/`);
  const photos = (Array.isArray(b.photos) ? b.photos : []).filter(own).slice(0, 6);
  const vals = [name, String(b.description || '').trim().slice(0, 2000) || null, price, stock, variants, photos[0] || null, photos, cat?.id || null, Boolean(b.featured), b.active !== false, Number(b.sort_order) || 100];
  const r = b.id
    ? await one('UPDATE shop_products SET name=$1, description=$2, price_kobo=$3, stock=$4, variants=$5, photo_path=$6, photos=$7, category_id=$8, featured=$9, active=$10, sort_order=$11 WHERE id=$12 AND parish_id=$13 RETURNING id', [...vals, b.id, ctx.parish.id])
    : await one('INSERT INTO shop_products (name, description, price_kobo, stock, variants, photo_path, photos, category_id, featured, active, sort_order, parish_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id', [...vals, ctx.parish.id]);
  return r ? NextResponse.json(r) : jsonError('Not found', 404);
}
