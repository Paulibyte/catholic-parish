'use client';
import { useEffect, useState } from 'react';
import { api } from './api';

const fmt = (k) => (k ? `₦${(Number(k) / 100).toLocaleString()}` : '');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SLOTS = [['full', 'Full day'], ['morning', 'Morning (8 am – 2 pm)'], ['evening', 'Evening (3 pm – 10 pm)']];
const shiftMonth = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + n, 1)); return d.toISOString().slice(0, 7); };

export default function HallForm({ halls, earliest, latest, eventTypes, user }) {
  const [hallId, setHallId] = useState(halls[0]?.id);
  const hall = halls.find((h) => h.id === hallId) || halls[0];
  const [ym, setYm] = useState(earliest.slice(0, 7));
  const [busyDays, setBusyDays] = useState({});
  const [date, setDate] = useState('');
  const halfOk = Boolean(hall?.price_half_kobo) || !hall?.price_full_kobo;
  const [f, setF] = useState({ slot: 'full', event_type: eventTypes[0], title: '', guests: '', contact_name: user.name, contact_phone: user.phone || '', notes: '' });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [done, setDone] = useState(false);

  useEffect(() => {
    if (!hall) return;
    fetch(`/api/book/hall-month?hall=${hall.id}&ym=${ym}`).then((r) => r.json()).then((r) => setBusyDays(r && !r.error ? r : {}));
  }, [hall, ym]);

  if (!hall) return <p className="muted">The parish has not listed its hall yet. Please contact the parish office.</p>;

  const [y, m] = ym.split('-').map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => `${ym}-${String(i + 1).padStart(2, '0')}`)];
  const state = (d) => (d < earliest || d > latest ? 'off' : busyDays[d] || 'free');
  const slotFree = (slot) => { const s = busyDays[date]; if (!s) return true; if (s === 'booked' || s === 'blocked') return false; return slot !== 'full' && slot !== s; };

  function pick(d) { const s = state(d); if (s === 'off' || s === 'booked' || s === 'blocked') return; setDate(d); setErr(''); setF({ ...f, slot: s === 'free' ? f.slot : s === 'morning' ? 'evening' : 'morning' }); }
  async function send(e) {
    e.preventDefault(); setErr('');
    if (!date) return setErr('Tap a free date on the calendar.');
    setBusy(true);
    try { await api('/api/book/hall', { body: { ...f, hall_id: hall.id, date } }); setDone(true); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }

  if (done) return (
    <div className="card">
      <p className="okmsg">Your request has been sent. The parish office will review it and tell you the price and deposit. You will get a notification.</p>
      <a className="btn" href="/app/book/mine">My bookings</a>
    </div>
  );

  return (
    <form className="card" onSubmit={send}>
      {halls.length > 1 && <div className="chips" style={{ marginBottom: 10 }}>{halls.map((h) => <button key={h.id} type="button" className={`chip ${h.id === hall.id ? 'on' : ''}`} onClick={() => { setHallId(h.id); setDate(''); }}>{h.name}</button>)}</div>}
      {hall.photo_url && <img src={hall.photo_url} alt="" style={{ width: '100%', maxHeight: 200, objectFit: 'cover', borderRadius: 12, marginBottom: 10 }} />}
      <b>{hall.name}</b>{hall.capacity ? <span className="small muted"> &middot; up to {hall.capacity.toLocaleString()} guests</span> : null}
      {hall.description && <p className="small" style={{ margin: '4px 0' }}>{hall.description}</p>}
      <p className="small muted" style={{ margin: '4px 0 0' }}>
        {hall.price_full_kobo ? <>Full day {fmt(hall.price_full_kobo)}</> : 'Price given on approval'}{hall.price_half_kobo ? <> &middot; Half day {fmt(hall.price_half_kobo)}</> : null}{hall.deposit_kobo ? <> &middot; Deposit {fmt(hall.deposit_kobo)}</> : null}
      </p>

      <div className="cal-head">
        <button type="button" className="btn ghost sm" disabled={ym <= earliest.slice(0, 7)} onClick={() => setYm(shiftMonth(ym, -1))}>&lsaquo;</button>
        <b>{MONTHS[m - 1]} {y}</b>
        <button type="button" className="btn ghost sm" disabled={ym >= latest.slice(0, 7)} onClick={() => setYm(shiftMonth(ym, 1))}>&rsaquo;</button>
      </div>
      <div className="hallcal">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <div key={i} className="dow">{d}</div>)}
        {cells.map((d, i) => d ? <button type="button" key={d} className={`day ${state(d)} ${d === date ? 'sel' : ''}`} onClick={() => pick(d)}>{Number(d.slice(8))}</button> : <div key={`x${i}`} />)}
      </div>
      <div className="hallcal-key small muted"><span className="k free" /> Free <span className="k morning" /> Half taken <span className="k booked" /> Booked</div>

      {date && <>
        <label>Time</label>
        <div className="chips">{SLOTS.filter(([k]) => k === 'full' || halfOk).map(([k, l]) => <button type="button" key={k} disabled={!slotFree(k)} style={!slotFree(k) ? { opacity: 0.4 } : null} className={`chip ${f.slot === k ? 'on' : ''}`} onClick={() => setF({ ...f, slot: k })}>{l}</button>)}</div>
        <label>Event</label>
        <select value={f.event_type} onChange={(e) => setF({ ...f, event_type: e.target.value })}>{eventTypes.map((t) => <option key={t}>{t}</option>)}</select>
        <label>Title (optional)</label><input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Wedding of Chidi & Amaka" />
        <label>Expected guests</label><input type="number" min="1" value={f.guests} onChange={(e) => setF({ ...f, guests: e.target.value })} />
        <div className="grid2">
          <div><label>Contact name</label><input value={f.contact_name} onChange={(e) => setF({ ...f, contact_name: e.target.value })} /></div>
          <div><label>Phone</label><input inputMode="tel" value={f.contact_phone} onChange={(e) => setF({ ...f, contact_phone: e.target.value })} /></div>
        </div>
        <label>Anything else (optional)</label><textarea rows={2} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} placeholder="e.g. we need chairs and canopies" />
        {hall.rules && <details className="small" style={{ marginTop: 10 }}><summary>Hall rules</summary><div style={{ whiteSpace: 'pre-wrap', marginTop: 6 }}>{hall.rules}</div></details>}
      </>}
      {err && <div className="err">{err}</div>}
      <button className="btn block" style={{ marginTop: 14 }} disabled={busy || !date}>{busy ? 'Sending…' : date ? `Request ${new Date(`${date}T12:00:00Z`).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', timeZone: 'UTC' })}` : 'Choose a date'}</button>
      <p className="small muted" style={{ marginTop: 8 }}>Nothing to pay yet. The parish approves the request first.</p>
    </form>
  );
}
