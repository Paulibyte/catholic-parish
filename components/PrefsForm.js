'use client';
import { useEffect, useState } from 'react';
import { api } from './api';
import { isNativeApp, notificationStatus, openExactAlarmSettings, requestNotifications, syncReminders } from './native';
import OfflineSaver from './OfflineSaver';
import PushToggle from './PushToggle';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const EXTRAS = [['opening', 'Opening versicles (Thou, O Lord, wilt open my lips)'], ['memorare', 'The Memorare at the end'], ['st-michael', 'Prayer to St Michael at the end']];
const SUGGESTED = [
  { prayer_key: 'angelus', label: 'Morning Angelus', time: '06:00' },
  { prayer_key: 'angelus', label: 'Noon Angelus', time: '12:00' },
  { prayer_key: 'divine-mercy-chaplet', label: 'Hour of Mercy', time: '15:00' },
  { prayer_key: 'angelus', label: 'Evening Angelus', time: '18:00' },
  { prayer_key: 'rosary', label: 'Evening Rosary', time: '20:00' },
];

export default function PrefsForm({ initial, voices, latinVoices, ttsOn, defaultVoice, prayers, songs = {}, apkAvailable }) {
  const [p, setP] = useState(initial);
  const [native, setNative] = useState(false);
  const [ns, setNs] = useState(null); // notification status on this phone
  const refreshStatus = async () => setNs(await notificationStatus());
  useEffect(() => { if (isNativeApp()) { setNative(true); refreshStatus(); } }, []);
  async function syncNow(list, ask) {
    const r = await syncReminders(list, { ask });
    await refreshStatus();
    return r;
  }
  const [msg, setMsg] = useState('');
  const [previewing, setPreviewing] = useState(false);

  async function save(patch) {
    setP((cur) => ({ ...cur, ...patch }));
    try {
      const r = await api('/api/me/prefs', { method: 'PUT', body: patch }); setP(r); setMsg('Saved'); setTimeout(() => setMsg(''), 1500);
      if (patch.reminders && isNativeApp()) await syncNow(r.reminders, true);
    }
    catch (e) { setMsg(e.message); }
  }

  const voice = p.voice || (ttsOn ? defaultVoice : 'device');
  function preview() {
    const text = 'Hail Mary, full of grace, the Lord is with thee.';
    setPreviewing(true);
    if (voice === 'device' || !ttsOn) {
      const u = new SpeechSynthesisUtterance(text); u.rate = p.rate; u.onend = () => setPreviewing(false);
      window.speechSynthesis.cancel(); window.speechSynthesis.speak(u);
    } else {
      const a = new Audio(`/api/tts?v=${encodeURIComponent(voice)}&r=${p.rate}&t=${encodeURIComponent(text)}`);
      a.onended = a.onerror = () => setPreviewing(false); a.play().catch(() => setPreviewing(false));
    }
  }

  const reminders = p.reminders || [];
  const setReminders = (list) => save({ reminders: list });
  const add = (r) => setReminders([...reminders, { id: Math.random().toString(36).slice(2, 10), days: [0, 1, 2, 3, 4, 5, 6], enabled: true, ...r }]);
  const upd = (id, patch) => setReminders(reminders.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const options = [{ key: 'rosary', title: 'Holy Rosary (today’s mysteries)' }, ...prayers];

  return (
    <>
      <div className="card">
        <h3>Listening</h3>
        <label>Voice</label>
        <select value={voice} onChange={(e) => save({ voice: e.target.value })}>
          {ttsOn && voices.map((v) => <option key={v.id} value={v.id}>{v.label} &mdash; {v.desc}</option>)}
          <option value="device">Phone&rsquo;s own voice (works offline)</option>
        </select>
        {!ttsOn && <p className="small muted" style={{ marginTop: 6 }}>Natural voices will appear here once the parish server switches them on.</p>}
        <label>Speed: {p.rate}&times;</label>
        <input type="range" min="0.6" max="1.5" step="0.05" value={p.rate} onChange={(e) => setP({ ...p, rate: Number(e.target.value) })} onPointerUp={(e) => save({ rate: Number(e.target.value) })} onKeyUp={(e) => save({ rate: Number(e.target.value) })} />
        <button className="btn ghost sm" onClick={preview} disabled={previewing} style={{ marginTop: 8 }}>{previewing ? 'Playing…' : '▶ Preview voice'}</button>
        {songs.any && <label className="check"><input type="checkbox" checked={p.play_song} onChange={(e) => save({ play_song: e.target.checked })} /> Play hymns before and after prayers</label>}
        {songs.between && p.play_song && <label className="check"><input type="checkbox" checked={p.song_breaks !== false} onChange={(e) => save({ song_breaks: e.target.checked })} /> Short hymn between decades of the Rosary</label>}
        <label>Prayer language</label>
        <div className="chips">{[['en', 'English'], ['la', 'Latin'], ['both', 'Latin + English']].map(([k, l]) => (
          <button key={k} className={`chip ${p.prayer_lang === k ? 'on' : ''}`} onClick={() => save({ prayer_lang: k })}>{l}</button>
        ))}</div>
        <p className="small muted" style={{ marginTop: 4 }}>Prayers without a Latin version stay in English.</p>
        <label>Latin voice</label>
        <select value={p.latin_voice || (ttsOn ? latinVoices[0].id : 'device')} onChange={(e) => save({ latin_voice: e.target.value })}>
          {ttsOn && latinVoices.map((v) => <option key={v.id} value={v.id}>{v.label} &mdash; {v.desc}</option>)}
          <option value="device">Phone&rsquo;s own voice</option>
        </select>
        <label>Text size</label>
        <div className="chips">{[['sm', 'Small'], ['md', 'Normal'], ['lg', 'Large'], ['xl', 'Extra large']].map(([k, l]) => (
          <button key={k} className={`chip ${p.text_size === k ? 'on' : ''}`} onClick={() => save({ text_size: k })}>{l}</button>
        ))}</div>
      </div>

      <div className="card">
        <h3>My Rosary</h3>
        {EXTRAS.map(([k, l]) => (
          <label key={k} className="check"><input type="checkbox" checked={p.rosary_extras.includes(k)}
            onChange={(e) => save({ rosary_extras: e.target.checked ? [...p.rosary_extras, k] : p.rosary_extras.filter((x) => x !== k) })} /> {l}</label>
        ))}
      </div>

      <div className="card">
        <h3>Prayer reminders</h3>
        {native ? (
          ns && (ns.display !== 'granted' ? (
            <div className="bank" style={{ marginBottom: 10 }}>
              <b>Notifications are off</b>
              <p className="small muted" style={{ margin: '4px 0 8px' }}>Allow notifications so your prayer alarms can ring.</p>
              <button className="btn sm" onClick={async () => { await requestNotifications(); await syncNow(reminders, false); }}>Allow notifications</button>
            </div>
          ) : (
            <>
              <p className="small" style={{ color: 'var(--ok)' }}>&#10003; {ns.scheduled} alarm{ns.scheduled === 1 ? '' : 's'} set on this phone. Tap an alarm to hear the parish song, then the prayer.</p>
              {ns.exact !== 'granted' && (
                <div className="bank" style={{ marginBottom: 10 }}>
                  <p className="small" style={{ margin: '0 0 8px' }}>Alarms may ring a few minutes late. For the exact minute, allow <b>Alarms &amp; reminders</b> for this app.</p>
                  <button className="btn ghost sm" onClick={async () => { await openExactAlarmSettings(); await syncNow(reminders, false); }}>Open setting</button>
                </div>
              )}
            </>
          ))
        ) : (
          <p className="small muted">You get a notification at each time below when notifications are turned on for this device (install the app on your home screen for the most reliable reminders). The Android app rings a full alarm with the parish hymn.{apkAvailable && <> <a href="/download"><b>Get the Android app</b></a></>}</p>
        )}
        {reminders.map((r) => (
          <div key={r.id} style={{ borderTop: '1px solid var(--line)', padding: '10px 0' }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input type="time" value={r.time} style={{ width: 'auto', flex: '0 0 auto', minWidth: 132 }} onChange={(e) => upd(r.id, { time: e.target.value })} />
              <select value={r.prayer_key} style={{ flex: 1, minWidth: 0 }} onChange={(e) => upd(r.id, { prayer_key: e.target.value, label: options.find((o) => o.key === e.target.value)?.title })}>
                {options.map((o) => <option key={o.key} value={o.key}>{o.title}</option>)}
              </select>
              <input type="checkbox" checked={r.enabled} onChange={(e) => upd(r.id, { enabled: e.target.checked })} aria-label="On" />
            </div>
            <div className="chips" style={{ marginTop: 8 }}>
              {DAYS.map((d, i) => (
                <button key={d} className={`chip ${r.days.includes(i) ? 'on' : ''}`}
                  onClick={() => upd(r.id, { days: r.days.includes(i) ? r.days.filter((x) => x !== i) : [...r.days, i].sort() })}>{d}</button>
              ))}
              <button className="chip" onClick={() => setReminders(reminders.filter((x) => x.id !== r.id))}>Remove</button>
            </div>
          </div>
        ))}
        <div className="section-label">Quick add</div>
        <div className="chips">
          {SUGGESTED.filter((s) => !reminders.some((r) => r.time === s.time)).map((s) => (
            <button key={s.time} className="chip" onClick={() => add(s)}>+ {s.label} ({s.time})</button>
          ))}
          <button className="chip" onClick={() => add({ prayer_key: 'angelus', label: 'The Angelus', time: '07:00' })}>+ Custom</button>
        </div>
      </div>
      <div className="card">
        <h3>Parish notifications</h3>
        <PushToggle />
        <label className="check"><input type="checkbox" checked={p.notify_news !== false} onChange={(e) => save({ notify_news: e.target.checked })} /> News and announcements</label>
        <label className="check"><input type="checkbox" checked={p.notify_reflections !== false} onChange={(e) => save({ notify_reflections: e.target.checked })} /> Today&rsquo;s reflection (around 6 am)</label>
        <p className="small muted">Everything also appears in the bell at the top of the app.</p>
      </div>
      <OfflineSaver />
      {msg && <div className="okmsg" style={{ position: 'fixed', top: 60, right: 16, background: '#fff', padding: '6px 12px', borderRadius: 8, boxShadow: '0 2px 8px rgba(0,0,0,.15)' }}>{msg}</div>}
    </>
  );
}
