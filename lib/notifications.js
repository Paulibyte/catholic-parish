import { q, one } from './db.js';

/** Notifications for a member: parish-wide ones and those addressed to them, newest first. */
export const listFor = (ctx, limit = 50) => q(
  `SELECT id, topic, title, body, url, created_at FROM notifications
   WHERE parish_id = $1 AND (user_id IS NULL OR user_id = $2) AND created_at > now() - interval '60 days'
   ORDER BY created_at DESC LIMIT $3`, [ctx.parish.id, ctx.user.id, limit]);

export async function unreadCount(ctx) {
  const r = await one(
    `SELECT COUNT(*)::int AS n FROM notifications n
     WHERE n.parish_id = $1 AND (n.user_id IS NULL OR n.user_id = $2)
       AND n.created_at > COALESCE((SELECT notifications_seen_at FROM user_prefs WHERE user_id = $2), now() - interval '7 days')
       AND n.created_at > now() - interval '60 days'`, [ctx.parish.id, ctx.user.id]);
  return r?.n || 0;
}

export const markSeen = (userId) => q(
  `INSERT INTO user_prefs (user_id, notifications_seen_at) VALUES ($1, now())
   ON CONFLICT (user_id) DO UPDATE SET notifications_seen_at = now()`, [userId]);
