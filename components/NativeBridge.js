'use client';
// Runs on every member page. Inside the Android app it:
//  - opens the right prayer when a prayer alarm is tapped
//  - keeps the phone's alarms in step with the member's saved reminders
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { isNativeApp, syncReminders } from './native';

export default function NativeBridge() {
  const router = useRouter();
  useEffect(() => {
    if (!isNativeApp()) return;
    const ln = window.Capacitor?.Plugins?.LocalNotifications;
    let handle;
    try {
      // Depending on the app build, addListener returns the handle directly or a promise of it: accept both.
      const r = ln?.addListener('localNotificationActionPerformed', (e) => {
        const url = e?.notification?.extra?.url;
        if (url && url.startsWith('/')) router.push(url);
      });
      Promise.resolve(r).then((h) => { handle = h; }).catch(() => {});
    } catch (e) { console.warn('alarm listener', e); }

    // Parish notifications through Firebase, when this app build includes it (user agent says " fcm/1").
    const push = window.Capacitor?.Plugins?.PushNotifications;
    const handles = [];
    if (push && navigator.userAgent.includes(' fcm/')) {
      (async () => {
        try {
          await push.createChannel({ id: 'parish-news', name: 'Parish news', description: 'Announcements and reflections', importance: 4, visibility: 1, vibration: true });
          handles.push(await push.addListener('registration', ({ value }) => {
            fetch('/api/push/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'fcm', token: value }) }).catch(() => {});
          }));
          handles.push(await push.addListener('pushNotificationReceived', () => window.dispatchEvent(new Event('pc:notifications'))));
          handles.push(await push.addListener('pushNotificationActionPerformed', (e) => {
            const url = e?.notification?.data?.url;
            if (url && url.startsWith('/')) router.push(url);
          }));
          let perm = await push.checkPermissions();
          if (perm.receive === 'prompt') perm = await push.requestPermissions();
          if (perm.receive === 'granted') await push.register();
        } catch (e) { /* notifications stay in the in-app bell */ }
      })();
    }

    const resync = async () => {
      try {
        const prefs = await fetch('/api/me/prefs', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null));
        if (prefs) await syncReminders(prefs.reminders, { ask: prefs.reminders.length > 0 });
      } catch {}
    };
    // Once per app start (and at most every 6 hours) re-check alarms, e.g. after the member edited them on the web.
    const last = Number(sessionStorage.getItem('pc-sync') || 0);
    if (Date.now() - last > 6 * 3600e3) { sessionStorage.setItem('pc-sync', String(Date.now())); resync(); }
    return () => { handle?.remove?.(); handles.forEach((h) => h?.remove?.()); };
  }, [router]);
  return null;
}
