// Prayer reminders for the installed web app (iPhone and any browser). The Android app rings its own
// alarms on the phone, so FCM devices are skipped here.
import { q, one } from './db.js';
import { sendToDevice, vapidKeys } from './push.js';
import { hit } from './ratelimit.js';

const url = (key) => (key === 'rosary' ? '/app/rosary/today?autoplay=1' : `/app/prayers/${encodeURIComponent(key)}?autoplay=1`);

export async function sendPrayerReminders(now = Date.now()) {
  const lagos = (ms) => new Date(ms + 3600e3).toISOString();
  // this minute and the one before, in case the worker was a little late; duplicates are skipped below
  const minutes = [...new Set([lagos(now).slice(11, 16), lagos(now - 60e3).slice(11, 16)])];
  const day = lagos(now).slice(0, 10);
  const vapid = await vapidKeys().catch(() => null);
  if (!vapid) return 0;
  const rows = await q(`SELECT p.user_id, p.reminders FROM user_prefs p
    WHERE EXISTS (SELECT 1 FROM jsonb_array_elements(CASE WHEN jsonb_typeof(p.reminders) = 'array' THEN p.reminders ELSE '[]'::jsonb END) r
                  WHERE (r->>'enabled')::boolean IS NOT FALSE AND r->>'time' = ANY($1::text[]))
      AND EXISTS (SELECT 1 FROM push_devices d WHERE d.user_id = p.user_id AND d.kind = 'webpush')`, [minutes]);
  let sent = 0;
  for (const row of rows) {
    const due = row.reminders.filter((r) => r.enabled !== false && minutes.includes(r.time));
    const devices = await q(`SELECT * FROM push_devices WHERE user_id = $1 AND kind = 'webpush'`, [row.user_id]);
    for (const r of due) {
      const once = await hit(`remind:${row.user_id}:${r.id || r.time}:${day}`, 1, 86400 * 2);
      if (!once.ok) continue;
      const msg = { title: `\u{1F514} Time to pray: ${r.label || 'Prayer'}`, body: 'Tap to pray now.', url: url(r.prayer_key), tag: `remind-${r.id || r.time}` };
      for (const d of devices) {
        const res = await sendToDevice(d, msg, { vapid });
        if (res === 'gone') await one('DELETE FROM push_devices WHERE id = $1', [d.id]);
        else if (res === 'ok') { sent++; await one('UPDATE push_devices SET last_ok_at = now() WHERE id = $1', [d.id]); }
      }
    }
  }
  return sent;
}
