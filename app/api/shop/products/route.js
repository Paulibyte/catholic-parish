// Current price/stock for the items in a member's cart (the cart itself lives on the phone).
import { NextResponse } from 'next/server';
import { q } from '@/lib/db';
import { requireMember } from '@/lib/auth';
import { fileUrl } from '@/lib/storage';

export const dynamic = 'force-dynamic';
export async function GET(req) {
  const { ctx, error } = await requireMember();
  if (error) return error;
  const ids = (new URL(req.url).searchParams.get('ids') || '').split(',').map(Number).filter(Boolean).slice(0, 50);
  const rows = ids.length ? await q('SELECT id, name, price_kobo, stock, variants, photo_path, active FROM shop_products WHERE parish_id = $1 AND id = ANY($2::int[])', [ctx.parish.id, ids]) : [];
  return NextResponse.json(rows.map((p) => ({ id: p.id, name: p.name, price: Number(p.price_kobo) / 100, stock: p.stock, variants: p.variants, photo: fileUrl(p.photo_path), active: p.active })));
}
