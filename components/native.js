'use client';
// Helpers for when the web app runs inside the Parish Connect Android app (Capacitor).

export const isNativeApp = () => typeof window !== 'undefined' && Boolean(window.Capacitor?.isNativePlatform?.());
const LN = () => window.Capacitor?.Plugins?.LocalNotifications;

/** Alarm sound tag the app build put in its user agent, e.g. "ParishConnectApp/1 alarm/696d08bb". */
const alarmTag = () => (navigator.userAgent.match(/ParishConnectApp\/\d+ alarm\/(\w+)/) || [])[1] || 'default';
const channelId = () => `prayer-${alarmTag()}`;

export const reminderUrl = (key) => (key === 'rosary' ? '/app/rosary/today?autoplay=1' : `/app/prayers/${encodeURIComponent(key)}?autoplay=1`);

/** Stable positive 31-bit id from a string (notification ids must be ints). */
function idFor(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return Math.abs(h) % 2000000000 || 1;
}

export async function notificationStatus() {
  const ln = LN();
  if (!ln) return null;
  const perm = await ln.checkPermissions();
  let exact = 'granted';
  try { exact = (await ln.checkExactNotificationSetting()).exact_alarm; } catch {}
  const pending = await ln.getPending().catch(() => ({ notifications: [] }));
  return { display: perm.display, exact, scheduled: pending.notifications.length };
}

export async function requestNotifications() {
  const ln = LN();
  if (!ln) return null;
  return ln.requestPermissions();
}

export async function openExactAlarmSettings() {
  try { await LN()?.changeExactNotificationSetting(); } catch {}
}

/** Replace all scheduled prayer alarms with the member's current reminders. */
export async function syncReminders(reminders, { ask = false } = {}) {
  const ln = LN();
  if (!ln) return { ok: false, reason: 'not-app' };
  let perm = await ln.checkPermissions();
  if (perm.display !== 'granted' && ask) perm = await ln.requestPermissions();
  if (perm.display !== 'granted') return { ok: false, reason: 'permission' };

  const cid = channelId();
  try {
    const { channels } = await ln.listChannels();
    for (const c of channels) if (c.id.startsWith('prayer-') && c.id !== cid) await ln.deleteChannel({ id: c.id });
  } catch {}
  await ln.createChannel({
    id: cid, name: 'Prayer reminders', description: 'Rings at your prayer times',
    importance: 5, visibility: 1, sound: 'prayer_alarm.wav', vibration: true, lights: true, lightColor: '#C9A227',
  });

  const pending = await ln.getPending();
  if (pending.notifications.length) await ln.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });

  const list = [];
  for (const r of reminders || []) {
    if (!r.enabled || !/^\d\d:\d\d$/.test(r.time)) continue;
    const [hour, minute] = r.time.split(':').map(Number);
    for (const d of r.days || []) {
      list.push({
        id: idFor(`${r.id}:${d}`),
        title: r.label || 'Time to pray',
        body: 'Tap to pray and listen.',
        channelId: cid,
        sound: 'prayer_alarm.wav',
        smallIcon: 'ic_stat_cross',
        schedule: { on: { weekday: d + 1, hour, minute }, allowWhileIdle: true },
        extra: { url: reminderUrl(r.prayer_key) },
      });
    }
  }
  if (list.length) await ln.schedule({ notifications: list });
  return { ok: true, count: list.length };
}

export async function cancelAllReminders() {
  const ln = LN();
  if (!ln) return;
  const pending = await ln.getPending().catch(() => ({ notifications: [] }));
  if (pending.notifications.length) await ln.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
}

/** Remove everything stored on this device (used at sign-out). */
export async function clearDeviceData() {
  try { await cancelAllReminders(); } catch {}
  try { if ('caches' in window) for (const k of await caches.keys()) await caches.delete(k); } catch {}
  try { navigator.serviceWorker?.controller?.postMessage({ type: 'clear' }); } catch {}
}
