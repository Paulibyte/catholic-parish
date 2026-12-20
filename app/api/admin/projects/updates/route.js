import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { PROJECT_EDITORS, notifySupporters } from '@/lib/projects';

export const dynamic = 'force-dynamic';
// Progress report from the site: "Roofing completed", with photos and % of work done.
export async function POST(req) {
  const { ctx, error } = await requireMember({ roles: PROJECT_EDITORS });
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  const p = await one('SELECT * FROM projects WHERE id = $1 AND parish_id = $2', [Number(b.project_id) || 0, ctx.parish.id]);
  if (!p) return jsonError('Not found', 404);
  const title = String(b.title || '').trim().slice(0, 120);
  if (!title) return jsonError('Give the update a title, e.g. "Roofing completed".');
  const pct = b.progress_pct === '' || b.progress_pct == null ? null : Math.round(Number(b.progress_pct));
  if (pct !== null && !(pct >= 0 && pct <= 100)) return jsonError('Work done must be between 0 and 100%.');
  const photos = (Array.isArray(b.photos) ? b.photos : []).filter((x) => typeof x === 'string' && x.startsWith(`parish-${ctx.parish.id}/`)).slice(0, 10);
  const u = await one('INSERT INTO project_updates (project_id, title, body, photos, progress_pct, author_id) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id',
    [p.id, title, String(b.body || '').trim().slice(0, 5000) || null, photos, pct, ctx.user.id]);
  const told = b.notify ? await notifySupporters(p, `${p.title}: ${title}`, pct !== null ? `Work is now ${pct}% done. Tap to see the photos.` : 'Tap to see the latest progress.', `project-update:${u.id}`) : 0;
  return NextResponse.json({ id: u.id, notified: told });
}
export async function DELETE(req) {
  const { ctx, error } = await requireMember({ roles: PROJECT_EDITORS });
  if (error) return error;
  await one('DELETE FROM project_updates u USING projects p WHERE u.id = $1 AND u.project_id = p.id AND p.parish_id = $2', [Number(new URL(req.url).searchParams.get('id')), ctx.parish.id]);
  return NextResponse.json({ ok: true });
}
