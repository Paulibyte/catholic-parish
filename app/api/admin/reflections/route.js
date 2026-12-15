import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { kickJobs } from '@/lib/jobs';

export const dynamic = 'force-dynamic';
const ROLES = ['admin', 'priest'];

export async function POST(req) {
  const { ctx, error } = await requireMember({ roles: ROLES });
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  const title = String(b.title || '').trim().slice(0, 200);
  const body = String(b.body || '').trim().slice(0, 20000);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.day || '')) return jsonError('Choose the day this reflection is for.');
  if (!title || !body) return jsonError('Add a title and the reflection text.');
  const vals = [b.day, title, String(b.scripture || '').trim().slice(0, 200) || null, body, b.audio_path || null,
    String(b.author_name || ctx.user.name).trim().slice(0, 120), b.status === 'draft' ? 'draft' : 'published'];
  const row = b.id
    ? await one(`UPDATE reflections SET day=$1, title=$2, scripture=$3, body=$4, audio_path=$5, author_name=$6, status=$7, updated_at=now()
                 WHERE id=$8 AND parish_id=$9 RETURNING id`, [...vals, b.id, ctx.parish.id])
    : await one(`INSERT INTO reflections (day, title, scripture, body, audio_path, author_name, status, parish_id, author_id)
                 VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`, [...vals, ctx.parish.id, ctx.user.id]);
  if (row) kickJobs();
  return row ? NextResponse.json(row) : jsonError('Not found', 404);
}

export async function DELETE(req) {
  const { ctx, error } = await requireMember({ roles: ROLES });
  if (error) return error;
  const id = Number(new URL(req.url).searchParams.get('id'));
  const row = await one('DELETE FROM reflections WHERE id = $1 AND parish_id = $2 RETURNING id', [id, ctx.parish.id]);
  return row ? NextResponse.json({ ok: true }) : jsonError('Not found', 404);
}
