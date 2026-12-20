// Stage 9: parish projects and appeals (building, renovation, vehicles, outreach...).
import { q, one } from './db.js';
import { createNotification } from './push.js';
import { kickJobs } from './jobs.js';
import { naira } from './giving.js';
import { fileUrl } from './storage.js';

export const PROJECT_EDITORS = ['admin', 'priest'];          // create projects and post progress
export const PROJECT_STAFF = ['admin', 'priest', 'finance']; // see donations and pledges
export const PROJECT_MONEY = ['admin', 'finance'];           // record office donations and pledges

/** Money raised (paid gifts) and number of givers for each project id. */
export async function totals(projectIds) {
  if (!projectIds.length) return {};
  const rows = await q(`SELECT purpose_id AS id, SUM(amount_kobo)::bigint AS raised, COUNT(DISTINCT COALESCE(user_id::text, donor_name))::int AS givers
    FROM gifts WHERE purpose = 'project' AND status = 'paid' AND purpose_id = ANY($1::int[]) GROUP BY purpose_id`, [projectIds]);
  const pledged = await q(`SELECT project_id AS id, SUM(amount_kobo)::bigint AS pledged FROM project_pledges WHERE status IN ('open','fulfilled') AND project_id = ANY($1::int[]) GROUP BY project_id`, [projectIds]);
  const work = await q(`SELECT DISTINCT ON (project_id) project_id AS id, progress_pct FROM project_updates WHERE progress_pct IS NOT NULL AND project_id = ANY($1::int[]) ORDER BY project_id, created_at DESC`, [projectIds]);
  const out = {};
  for (const id of projectIds) out[id] = { raised: 0, givers: 0, pledged: 0, work: null };
  for (const r of rows) Object.assign(out[r.id], { raised: Number(r.raised), givers: r.givers });
  for (const r of pledged) out[r.id].pledged = Number(r.pledged);
  for (const r of work) out[r.id].work = r.progress_pct;
  return out;
}

export function shapeProject(p, t = {}) {
  const target = p.target_kobo ? Number(p.target_kobo) : null;
  return {
    id: p.id, title: p.title, summary: p.summary, status: p.status, cover: fileUrl(p.cover_path), endsOn: p.ends_on || null, // select ends_on::text so the date never shifts with the server's time zone
    target, raised: t.raised || 0, givers: t.givers || 0, pledged: t.pledged || 0, work: t.work ?? null,
    pct: target ? Math.min(100, Math.round(((t.raised || 0) / target) * 100)) : null,
  };
}

/** A member's paid total to a project; marks their open pledge fulfilled when reached. */
export async function checkPledge(projectId, userId) {
  if (!userId) return null;
  const pl = await one(`SELECT * FROM project_pledges WHERE project_id = $1 AND user_id = $2 AND status = 'open'`, [projectId, userId]);
  if (!pl) return null;
  const paid = Number((await one(`SELECT COALESCE(SUM(amount_kobo), 0)::bigint AS s FROM gifts WHERE purpose = 'project' AND purpose_id = $1 AND user_id = $2 AND status = 'paid' AND created_at >= $3::timestamptz - interval '1 day'`, [projectId, userId, pl.created_at])).s);
  if (paid >= Number(pl.amount_kobo)) {
    await q(`UPDATE project_pledges SET status = 'fulfilled', fulfilled_at = now() WHERE id = $1`, [pl.id]);
    return { fulfilled: true, pledge: pl };
  }
  return { fulfilled: false, paid, pledge: pl };
}

/** Called from markPaid when a project donation is received. */
export async function afterProjectPaid(gift) {
  const r = await checkPledge(gift.purpose_id, gift.user_id);
  if (r?.fulfilled) {
    const p = await one('SELECT title, parish_id FROM projects WHERE id = $1', [gift.purpose_id]);
    await createNotification({ parishId: p.parish_id, userId: gift.user_id, topic: 'general', title: 'Pledge fulfilled \u2013 thank you!', body: `You have completed your pledge of ${naira(r.pledge.amount_kobo)} to ${p.title}. God bless you.`, url: `/app/projects/${gift.purpose_id}`, ref: `pledge-done:${r.pledge.id}` }).catch(() => {});
    kickJobs();
  }
}

/** Tell everyone who gave or pledged to a project (progress update, completion). */
export async function notifySupporters(project, title, body, ref) {
  const users = await q(`SELECT DISTINCT user_id FROM (
      SELECT user_id FROM gifts WHERE purpose = 'project' AND purpose_id = $1 AND status = 'paid' AND user_id IS NOT NULL
      UNION SELECT user_id FROM project_pledges WHERE project_id = $1 AND status <> 'cancelled' AND user_id IS NOT NULL) s`, [project.id]);
  for (const u of users) await createNotification({ parishId: project.parish_id, userId: u.user_id, topic: 'general', title, body, url: `/app/projects/${project.id}`, ref: `${ref}:${u.user_id}` }).catch(() => {});
  kickJobs();
  return users.length;
}

/** Worker job: remind members a week before (and on) their pledge due date, once each. */
export async function remindPledges() {
  const due = await q(`SELECT pl.*, pl.due_on::text AS due, p.title, p.parish_id AS pid FROM project_pledges pl JOIN projects p ON p.id = pl.project_id
    WHERE pl.status = 'open' AND pl.user_id IS NOT NULL AND pl.due_on IS NOT NULL AND p.status = 'active'
      AND pl.due_on <= (now() AT TIME ZONE 'Africa/Lagos')::date + 7 AND (pl.reminded_at IS NULL OR (pl.reminded_at < pl.due_on::timestamp AND pl.due_on <= (now() AT TIME ZONE 'Africa/Lagos')::date))
    LIMIT 200`);
  for (const pl of due) {
    const r = await checkPledge(pl.project_id, pl.user_id);
    if (r?.fulfilled) continue;
    const left = Number(pl.amount_kobo) - (r?.paid || 0);
    await q('UPDATE project_pledges SET reminded_at = now() WHERE id = $1', [pl.id]);
    await createNotification({ parishId: pl.pid, userId: pl.user_id, topic: 'general', title: `Pledge reminder: ${pl.title}`,
      body: `${naira(left)} of your ${naira(pl.amount_kobo)} pledge is due by ${new Date(`${pl.due}T12:00:00Z`).toLocaleDateString('en-NG', { day: 'numeric', month: 'long', timeZone: 'UTC' })}. Thank you for your support.`,
      url: `/app/projects/${pl.project_id}`, ref: `pledge-remind:${pl.id}:${new Date().toISOString().slice(0, 10)}` }).catch(() => {});
  }
  return due.length;
}
