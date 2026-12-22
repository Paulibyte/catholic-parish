import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { kickJobs } from '@/lib/jobs';
import { createNotification } from '@/lib/push';
import { naira } from '@/lib/giving';

import { hit, tooMany } from '@/lib/ratelimit';

export const dynamic = 'force-dynamic';
// A member promises an amount, to be paid by a date (one open pledge per project; making a new one replaces it).
export async function POST(req) {
  const { ctx, error } = await requireMember();
  if (error) return error;
  const lim = await hit(`pledge:${ctx.user.id}`, 20, 86400);
  if (!lim.ok) return tooMany(lim.retryAfter, 'Too many pledges today');
  const b = await req.json().catch(() => ({}));
  const p = await one(`SELECT * FROM projects WHERE id = $1 AND parish_id = $2 AND status = 'active' AND allow_pledges`, [Number(b.project_id) || 0, ctx.parish.id]);
  if (!p) return jsonError('This project is not taking pledges.');
  const kobo = Math.round(Number(b.amount) * 100);
  if (!(kobo >= 10000) || kobo > 5e9) return jsonError('Enter the amount you are pledging.');
  const today = new Date(Date.now() + 3600e3).toISOString().slice(0, 10);
  const due = /^\d{4}-\d{2}-\d{2}$/.test(b.due_on || '') ? b.due_on : null;
  if (due && due < today) return jsonError('Choose a date from today onwards.');
  await one(`UPDATE project_pledges SET status = 'cancelled' WHERE project_id = $1 AND user_id = $2 AND status = 'open'`, [p.id, ctx.user.id]);
  const pl = await one(`INSERT INTO project_pledges (project_id, parish_id, user_id, name, phone, amount_kobo, due_on, anonymous) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
    [p.id, ctx.parish.id, ctx.user.id, ctx.user.name, ctx.user.phone || null, kobo, due, Boolean(b.anonymous)]);
  await createNotification({ parishId: ctx.parish.id, userId: ctx.user.id, topic: 'general', title: 'Thank you for your pledge', body: `${naira(kobo)} to ${p.title}${due ? `, by ${new Date(`${due}T12:00:00Z`).toLocaleDateString('en-NG', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}` : ''}. We will remind you before it is due.`, url: `/app/projects/${p.id}`, ref: `pledge:${pl.id}` }).catch(() => {});
  kickJobs();
  return NextResponse.json({ id: pl.id });
}
export async function DELETE(req) {
  const { ctx, error } = await requireMember();
  if (error) return error;
  const id = Number(new URL(req.url).searchParams.get('id'));
  const r = await one(`UPDATE project_pledges SET status = 'cancelled' WHERE id = $1 AND user_id = $2 AND status = 'open' RETURNING id`, [id, ctx.user.id]);
  return r ? NextResponse.json({ ok: true }) : jsonError('Pledge not found.');
}
