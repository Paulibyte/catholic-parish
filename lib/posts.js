import { q, one } from './db.js';

const LIVE = `status = 'published' AND publish_at <= now() AND (expires_at IS NULL OR expires_at > now())`;
export const KIND_LABEL = { announcement: 'Announcement', news: 'News', bulletin: 'Bulletin', event: 'Event' };

export const feed = (parishId, { kind, limit = 50 } = {}) => q(
  `SELECT id, kind, title, body, images, pdf_path, pinned, publish_at, author_name FROM posts
   WHERE parish_id = $1 AND ${LIVE} ${kind ? 'AND kind = $3' : ''}
   ORDER BY pinned DESC, publish_at DESC LIMIT $2`, kind ? [parishId, limit, kind] : [parishId, limit]);

export const livePost = (parishId, id) => one(`SELECT * FROM posts WHERE id = $1 AND parish_id = $2 AND ${LIVE}`, [id, parishId]);
export const when = (d) => new Date(d).toLocaleString('en-NG', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Lagos' });
