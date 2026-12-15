'use client';
// Inside the Android app: offer one-tap prayer alarms to members who have none yet.
import { useEffect, useState } from 'react';
import { api } from './api';
import { isNativeApp, syncReminders } from './native';

const DEFAULTS = [
  { prayer_key: 'angelus', label: 'Morning Angelus', time: '06:00' },
  { prayer_key: 'angelus', label: 'Noon Angelus', time: '12:00' },
  { prayer_key: 'divine-mercy-chaplet', label: 'Hour of Mercy', time: '15:00' },
  { prayer_key: 'angelus', label: 'Evening Angelus', time: '18:00' },
].map((r, i) => ({ ...r, id: `default-${i}`, days: [0, 1, 2, 3, 4, 5, 6], enabled: true }));

export default function AlarmPrompt({ hasReminders }) {
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState('');
  useEffect(() => {
    if (!hasReminders && isNativeApp() && localStorage.getItem('pc-alarm-prompt') !== 'no') setShow(true);
  }, [hasReminders]);
  if (!show) return null;

  async function accept() {
    setBusy(true);
    try {
      const prefs = await api('/api/me/prefs', { method: 'PUT', body: { reminders: DEFAULTS } });
      const r = await syncReminders(prefs.reminders, { ask: true });
      setMsg(r.ok ? 'Prayer alarms set. You can change them under Me.' : 'Please allow notifications so the alarms can ring (Me \u2192 Prayer reminders).');
      setTimeout(() => setShow(false), 4000);
    } catch (e) { setMsg(e.message); } finally { setBusy(false); }
  }
  function dismiss() { localStorage.setItem('pc-alarm-prompt', 'no'); setShow(false); }

  return (
    <div className="card support-card">
      <b>{'\u{1F514}'} Set your prayer alarms?</b>
      <p className="small" style={{ margin: '6px 0 10px' }}>The Angelus at 6 am, 12 noon and 6 pm, and the Divine Mercy Chaplet at 3 pm. Tap the alarm to hear the parish song and pray along.</p>
      {msg ? <p className="small okmsg">{msg}</p> : (
        <div className="row-actions" style={{ marginTop: 0 }}>
          <button className="btn sm" onClick={accept} disabled={busy}>{busy ? 'Setting\u2026' : 'Yes, set them'}</button>
          <button className="btn ghost sm" onClick={dismiss}>Not now</button>
        </div>
      )}
    </div>
  );
}
