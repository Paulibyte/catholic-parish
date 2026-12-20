import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { PROJECT_MONEY } from '@/lib/projects';

export const dynamic = 'force-dynamic';
// Pledges made at a launching or on paper, entered by the office.
export async function POST(req) {
  const { ctx, error } = await requireMember({ roles: PROJECT_MONEY });
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  const p = await one('SELECT id FROM projects WHERE id = $1 AND parish_id = $2', [Number(b.project_id) || 0, ctx.parish.id]);
  if (!p) return jsonError('Not found', 404);
  const kobo = Math.round(Number(b.amount) * 100);
  if (!(kobo >= 100)) return jsonError('Enter the amount pledged.');
  let member = null;
  if (b.user_id) member = await one(`SELECT u.id, u.name, u.phone FROM users u JOIN memberships m ON m.user_id = u.id AND m.parish_id = $2 WHERE u.id = $1`, [b.user_id, ctx.parish.id]);
  const name = member?.name || String(b.name || '').trim().slice(0, 120);
  if (!name) return jsonError('Choose a member or type the name.');
  if (member) await one(`UPDATE project_pledges SET status = 'cancelled' WHERE project_id = $1 AND user_id = $2 AND status = 'open'`, [p.id, member.id]);
  const r = await one(`INSERT INTO project_pledges (project_id, parish_id, user_id, name, phone, amount_kobo, due_on, recorded_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
    [p.id, ctx.parish.id, member?.id || null, name, member?.phone || String(b.phone || '').trim().slice(0, 30) || null, kobo, /^\d{4}-\d{2}-\d{2}$/.test(b.due_on || '') ? b.due_on : null, ctx.user.id]);
  return NextResponse.json(r);
}
export async function PATCH(req) {
  const { ctx, error } = await requireMember({ roles: PROJECT_MONEY });
  if (error) return error;
  const { id, action } = await req.json().catch(() => ({}));
  const st = { fulfil: 'fulfilled', cancel: 'cancelled', reopen: 'open' }[action];
  if (!st) return jsonError('Unknown action.');
  const r = await one(`UPDATE project_pledges SET status = $3, fulfilled_at = CASE WHEN $3 = 'fulfilled' THEN now() ELSE NULL END WHERE id = $1 AND parish_id = $2 RETURNING id, status`, [Number(id) || 0, ctx.parish.id, st]);
  return r ? NextResponse.json(r) : jsonError('Not found', 404);
}
