// Append-only record of sensitive actions. Never throws: a failed audit write must not block the action.
import { one } from './db.js';
import { clientIp } from './ratelimit.js';

export async function audit(ctx, action, details = {}, req = null) {
  try {
    await one('INSERT INTO audit_log (parish_id, user_id, action, details, ip) VALUES ($1,$2,$3,$4,$5)',
      [ctx?.parish?.id || details.parish_id || null, ctx?.user?.id || null, action, details, (() => { try { return clientIp(req); } catch { return null; } })()]);
  } catch (e) { console.error('[audit]', e.message); }
}
