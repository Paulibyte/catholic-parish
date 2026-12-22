// Background jobs: turn newly-live posts and today's reflections into notifications, then push them.
// Run every minute by scripts/worker.mjs, and right away after an admin publishes something.
import { q, one } from './db.js';
import { createNotification, pushNotification } from './push.js';

const excerpt = (s, n = 140) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };
const KIND = { announcement: 'Announcement', news: 'News', bulletin: 'Bulletin', event: 'Event' };

export async function runJobs() {
  const out = { posts: 0, reflections: 0, pushed: 0 };
  // 1. Posts that have just gone live
  const posts = await q(
    `UPDATE posts SET notified_at = now()
     WHERE status = 'published' AND publish_at <= now() AND notified_at IS NULL AND (expires_at IS NULL OR expires_at > now())
     RETURNING id, parish_id, kind, title, body, notify`);
  for (const p of posts) {
    if (!p.notify) continue;
    const n = await createNotification({ parishId: p.parish_id, topic: 'news', title: `${KIND[p.kind] || 'News'}: ${p.title}`, body: excerpt(p.body), url: `/app/news/${p.id}`, ref: `post:${p.id}` });
    if (n) out.posts++;
  }
  // 2. Today's reflection, from 6 am Nigerian time
  const refl = await q(
    `UPDATE reflections SET notified_at = now()
     WHERE status = 'published' AND notified_at IS NULL
       AND day = (now() AT TIME ZONE 'Africa/Lagos')::date AND (now() AT TIME ZONE 'Africa/Lagos')::time >= '06:00'
     RETURNING id, parish_id, title, author_name`);
  for (const r of refl) {
    const n = await createNotification({ parishId: r.parish_id, topic: 'reflection', title: `Today's reflection: ${r.title}`, body: r.author_name ? `By ${r.author_name}` : null, url: `/app/reflections/${r.id}`, ref: `reflection:${r.id}` });
    if (n) out.reflections++;
  }
  // 3. Shop orders left unpaid too long go back on the shelf (notifications are created here, pushed below)
  try { const { expireUnpaidOrders } = await import('./shop.js'); out.expired = await expireUnpaidOrders(); } catch (e) { console.error('[shop expiry]', e.message); }
  try { const { remindPledges } = await import('./projects.js'); out.pledgeReminders = await remindPledges(); } catch (e) { console.error('[pledges]', e.message); }
  try { const { sendPrayerReminders } = await import('./reminders.js'); out.reminders = await sendPrayerReminders(); } catch (e) { console.error('[reminders]', e.message); }
  // Housekeeping: old rate-limit counters and old error reports
  try {
    await q(`DELETE FROM rate_limits WHERE window_start < now() - interval '2 days'`);
    await q(`DELETE FROM client_errors WHERE created_at < now() - interval '60 days'`);
  } catch (e) { console.error('[cleanup]', e.message); }
  // 4. Push anything not yet pushed (claim first, so two runs never send twice)
  for (;;) {
    const n = await one(`UPDATE notifications SET pushed_at = now() WHERE id = (
        SELECT id FROM notifications WHERE pushed_at IS NULL AND created_at > now() - interval '2 days' ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED)
      RETURNING *`);
    if (!n) break;
    const r = await pushNotification(n);
    out.pushed += r.sent;
  }
  return out;
}

let running = false;
/** Fire-and-forget from API routes after publishing. */
export function kickJobs() {
  if (running) return;
  running = true;
  runJobs().catch((e) => console.error('[jobs]', e.message)).finally(() => { running = false; });
}
