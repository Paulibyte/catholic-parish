import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { PROJECT_EDITORS, notifySupporters } from '@/lib/projects';
import { createNotification } from '@/lib/push';
import { kickJobs } from '@/lib/jobs';

export const dynamic = 'force-dynamic';
export async function POST(req) {
  const { ctx, error } = await requireMember({ roles: PROJECT_EDITORS });
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  const title = String(b.title || '').trim().slice(0, 120);
  if (!title) return jsonError('Give the project a title.');
  const target = b.target === '' || b.target == null ? null : Math.round(Number(b.target) * 100);
  if (target !== null && !(target > 0 && target < 1e13)) return jsonError('Check the target amount.');
  const status = ['draft', 'active', 'paused', 'completed'].includes(b.status) ? b.status : 'draft';
  const own = (p) => typeof p === 'string' && p.startsWith(`parish-${ctx.parish.id}/`);
  const photos = (Array.isArray(b.photos) ? b.photos : []).filter(own).slice(0, 10);
  const acc = b.account_id ? await one('SELECT id FROM parish_accounts WHERE id = $1 AND parish_id = $2 AND active', [Number(b.account_id), ctx.parish.id]) : null;
  const ends = /^\d{4}-\d{2}-\d{2}$/.test(b.ends_on || '') ? b.ends_on : null;
  const vals = [title, String(b.summary || '').trim().slice(0, 300) || null, String(b.body || '').trim().slice(0, 10000) || null, photos[0] || null, photos, target, ends, status,
    acc?.id || null, b.allow_pledges !== false, b.show_donors !== false, Boolean(b.show_amounts), Number(b.sort_order) || 100];
  const before = b.id ? await one('SELECT * FROM projects WHERE id = $1 AND parish_id = $2', [b.id, ctx.parish.id]) : null;
  if (b.id && !before) return jsonError('Not found', 404);
  const p = b.id
    ? await one(`UPDATE projects SET title=$1, summary=$2, body=$3, cover_path=$4, photos=$5, target_kobo=$6, ends_on=$7, status=$8, account_id=$9, allow_pledges=$10, show_donors=$11, show_amounts=$12, sort_order=$13,
        completed_at = CASE WHEN $8 = 'completed' AND completed_at IS NULL THEN now() WHEN $8 <> 'completed' THEN NULL ELSE completed_at END WHERE id=$14 RETURNING *`, [...vals, b.id])
    : await one(`INSERT INTO projects (title, summary, body, cover_path, photos, target_kobo, ends_on, status, account_id, allow_pledges, show_donors, show_amounts, sort_order, parish_id, created_by)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING *`, [...vals, ctx.parish.id, ctx.user.id]);
  // Announce once, when it first goes live (if asked).
  if (p.status === 'active' && !p.announced_at && b.announce) {
    await one('UPDATE projects SET announced_at = now() WHERE id = $1', [p.id]);
    await createNotification({ parishId: ctx.parish.id, topic: 'news', title: `New parish project: ${p.title}`, body: p.summary || 'Tap to see the project and support it.', url: `/app/projects/${p.id}`, ref: `project:${p.id}` }).catch(() => {});
    kickJobs();
  }
  if (p.status === 'completed' && before?.status !== 'completed') {
    await notifySupporters(p, `${p.title} is complete!`, 'Thank you for your support. God bless you abundantly.', `project-done:${p.id}`);
  }
  return NextResponse.json({ id: p.id, status: p.status });
}
