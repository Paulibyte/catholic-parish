import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireSuper } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const { error } = await requireSuper();
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  const title = String(b.title || '').trim().slice(0, 100), name = String(b.name || '').trim().slice(0, 150);
  if (!title || !name) return jsonError('Title and name are required.');
  const vals = [title, name, b.photo_path || null, String(b.bio || '').trim().slice(0, 4000) || null, Number(b.sort_order) || 100, b.is_active !== false];
  const row = b.id
    ? await one('UPDATE diocese_leaders SET title=$1, name=$2, photo_path=$3, bio=$4, sort_order=$5, is_active=$6 WHERE id=$7 RETURNING *', [...vals, b.id])
    : await one('INSERT INTO diocese_leaders (title, name, photo_path, bio, sort_order, is_active) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *', vals);
  return row ? NextResponse.json(row) : jsonError('Not found', 404);
}

export async function DELETE(req) {
  const { error } = await requireSuper();
  if (error) return error;
  const id = new URL(req.url).searchParams.get('id');
  await one('DELETE FROM diocese_leaders WHERE id = $1', [id]);
  return NextResponse.json({ ok: true });
}
