'use client';
// Turn phone/browser notifications on or off for this device.
// Inside the Android app this is handled by NativeBridge (Firebase); in a browser we use web push.
import { useEffect, useState } from 'react';
import { isNativeApp } from './native';

const b64ToBytes = (b64) => { const p = '='.repeat((4 - (b64.length % 4)) % 4); const s = atob((b64 + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(s, (c) => c.charCodeAt(0)); };

export default function PushToggle({ compact }) {
  const [state, setState] = useState('loading'); // unsupported | app | off | on | denied | loading | working
  const [err, setErr] = useState('');
  useEffect(() => {
    (async () => {
      if (isNativeApp()) return setState(navigator.userAgent.includes(' fcm/') ? 'app' : 'app-nofcm');
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return setState('unsupported');
      if (Notification.permission === 'denied') return setState('denied');
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      setState(sub ? 'on' : 'off');
    })().catch(() => setState('unsupported'));
  }, []);

  async function turnOn() {
    setErr(''); setState('working');
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') return setState(perm === 'denied' ? 'denied' : 'off');
      const { publicKey } = await fetch('/api/push/vapid').then((r) => r.json());
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(publicKey) });
      const j = sub.toJSON();
      const r = await fetch('/api/push/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'webpush', token: j.endpoint, keys: j.keys }) });
      if (!r.ok) throw new Error((await r.json()).error || 'Could not register');
      setState('on');
    } catch (e) { setErr(e.message || 'Could not turn on notifications.'); setState('off'); }
  }
  async function turnOff() {
    setState('working');
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      await fetch('/api/push/register', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: sub.endpoint }) }).catch(() => {});
      await sub.unsubscribe().catch(() => {});
    }
    setState('off');
  }

  if (state === 'loading' || state === 'app' || state === 'unsupported') return null;
  if (state === 'app-nofcm') return compact ? null : <p className="small muted">Parish notifications appear in the bell at the top of the app.</p>;
  return (
    <div className={compact ? 'bank' : 'card'} style={{ marginBottom: 12 }}>
      {!compact && <h3>Notifications on this device</h3>}
      {state === 'on' && <p className="small" style={{ margin: '0 0 8px', color: 'var(--ok)' }}>&#10003; This device gets parish notifications.</p>}
      {state === 'off' && <p className="small" style={{ margin: '0 0 8px' }}>Get a notification on this device when the parish posts news or a new reflection.</p>}
      {state === 'denied' && <p className="small" style={{ margin: 0 }}>Notifications are blocked for this site. Allow them in your browser&rsquo;s site settings, then come back.</p>}
      {state === 'off' && <button className="btn sm" onClick={turnOn}>Turn on notifications</button>}
      {state === 'on' && !compact && <button className="btn ghost sm" onClick={turnOff}>Turn off on this device</button>}
      {state === 'working' && <p className="small">Please wait&hellip;</p>}
      {err && <div className="err">{err}</div>}
    </div>
  );
}
