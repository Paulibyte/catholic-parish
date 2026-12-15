import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { kickJobs } from '@/lib/jobs';

export const dynamic = 'force-dynamic';
const ROLES = ['admin', 'priest'];
const KINDS = ['announcement', 'news', 'bulletin', 'event'];

/** "2026-12-20T09:30" typed in Nigerian time -> timestamptz */
const lagos = (s) => (s && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s) ? `${s}:00+01:00` : null);

export async function POST(req) {
  const { ctx, error } = await requireMember({ roles: ROLES });
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  const title = String(b.title || '').trim().slice(0, 200);
  if (!title) return jsonError('Add a title.');
  const images = (Array.isArray(b.images) ? b.images : []).filter((x) => typeof x === 'string' && x.startsWith(`parish-${ctx.parish.id}/`)).slice(0, 12);
  const pdf = typeof b.pdf_path === 'string' && b.pdf_path.startsWith(`parish-${ctx.parish.id}/`) ? b.pdf_path : null;
  if (!String(b.body || '').trim() && !images.length && !pdf) return jsonError('Add some text, a picture or a PDF.');
  const vals = [
    KINDS.includes(b.kind) ? b.kind : 'announcement', title, String(b.body || '').trim().slice(0, 30000), JSON.stringify(images), pdf,
    Boolean(b.pinned), lagos(b.publish_at) || new Date().toISOString(), lagos(b.expires_at), b.status === 'draft' ? 'draft' : 'published',
    b.notify !== false, String(b.author_name || ctx.user.name).trim().slice(0, 120),
  ];
  let row;
  if (b.id) {
    // Editing: if it hasn't gone out yet (or the date moved forward), let it notify when it goes live.
    row = await one(`UPDATE posts SET kind=$1, title=$2, body=$3, images=$4, pdf_path=$5, pinned=$6, publish_at=$7, expires_at=$8, status=$9,
        notify=$10, author_name=$11, updated_at=now(), notified_at = CASE WHEN $7::timestamptz > now() THEN NULL ELSE notified_at END
      WHERE id=$12 AND parish_id=$13 RETURNING id`, [...vals, b.id, ctx.parish.id]);
  } else {
    row = await one(`INSERT INTO posts (kind, title, body, images, pdf_path, pinned, publish_at, expires_at, status, notify, author_name, parish_id, author_id)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id`, [...vals, ctx.parish.id, ctx.user.id]);
  }
  if (!row) return jsonError('Not found', 404);
  kickJobs(); // send now if it is live
  return NextResponse.json(row);
}

export async function DELETE(req) {
  const { ctx, error } = await requireMember({ roles: ROLES });
  if (error) return error;
  const id = Number(new URL(req.url).searchParams.get('id'));
  const row = await one('DELETE FROM posts WHERE id = $1 AND parish_id = $2 RETURNING id', [id, ctx.parish.id]);
  if (row) await one('DELETE FROM notifications WHERE ref = $1', [`post:${id}`]);
  return row ? NextResponse.json({ ok: true }) : jsonError('Not found', 404);
}
