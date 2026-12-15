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
    const ln = window.Capacitor.Plugins.LocalNotifications;
    let handle;
    ln?.addListener('localNotificationActionPerformed', (e) => {
      const url = e?.notification?.extra?.url;
      if (url && url.startsWith('/')) router.push(url);
    }).then((h) => { handle = h; });

    const resync = async () => {
      try {
        const prefs = await fetch('/api/me/prefs', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null));
        if (prefs) await syncReminders(prefs.reminders, { ask: prefs.reminders.length > 0 });
      } catch {}
    };
    // Once per app start (and at most every 6 hours) re-check alarms, e.g. after the member edited them on the web.
    const last = Number(sessionStorage.getItem('pc-sync') || 0);
    if (Date.now() - last > 6 * 3600e3) { sessionStorage.setItem('pc-sync', String(Date.now())); resync(); }
    return () => { handle?.remove?.(); };
  }, [router]);
  return null;
}
