// Fixed-window rate limits kept in Postgres, so they survive restarts.
import { one } from './db.js';

// Plain module (no Next.js imports) so the background worker can use it too.
export function clientIp(req) {
  const h = req?.headers;
  if (!h?.get) return 'local';
  // Caddy/Nginx put the real address first in X-Forwarded-For.
  return (h.get('x-forwarded-for') || '').split(',')[0].trim() || h.get('x-real-ip') || 'local';
}

/** Count one hit on `key`. Returns { ok, retryAfter } — ok=false once more than `limit` hits fall in the window. */
export async function hit(key, limit, windowSec) {
  const start = new Date(Math.floor(Date.now() / (windowSec * 1000)) * windowSec * 1000);
  const r = await one(`INSERT INTO rate_limits (key, window_start, hits) VALUES ($1, $2, 1)
    ON CONFLICT (key, window_start) DO UPDATE SET hits = rate_limits.hits + 1 RETURNING hits`, [key, start]);
  const retryAfter = Math.ceil((start.getTime() + windowSec * 1000 - Date.now()) / 1000);
  return { ok: r.hits <= limit, hits: r.hits, retryAfter };
}

/** How many hits are already recorded (without adding one). */
export async function peek(key, windowSec) {
  const start = new Date(Math.floor(Date.now() / (windowSec * 1000)) * windowSec * 1000);
  return (await one('SELECT hits FROM rate_limits WHERE key = $1 AND window_start = $2', [key, start]))?.hits || 0;
}
export async function clear(key) { await one('DELETE FROM rate_limits WHERE key = $1', [key]); }

export function tooMany(retryAfter, what = 'Too many attempts') {
  const mins = Math.max(1, Math.ceil(retryAfter / 60));
  return Response.json({ error: `${what}. Please try again in ${mins} minute${mins === 1 ? '' : 's'}.` }, { status: 429, headers: { 'Retry-After': String(retryAfter) } });
}
