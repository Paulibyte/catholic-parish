'use client';
import { useState } from 'react';
import { api } from '../api';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const t12 = (t) => { const [h, m] = t.split(':').map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
const money = (v) => (v === '' || v == null ? '–' : `₦${Number(v).toLocaleString()}`);

export default function BookingSetup({ settings, times: t0, types: ty0, halls: h0, blocks: b0, accounts }) {
  const [s, setS] = useState(settings);
  const [times, setTimes] = useState(t0); const [time, setTime] = useState(null);
  const [types, setTypes] = useState(ty0); const [type, setType] = useState(null);
  const [halls, setHalls] = useState(h0); const [hall, setHall] = useState(null);
  const [blocks, setBlocks] = useState(b0); const [block, setBlock] = useState({ day: '', hall_id: '', reason: '' });
  const [msg, setMsg] = useState(''); const [err, setErr] = useState('');
  const flash = (m) => { setErr(''); setMsg(m); setTimeout(() => setMsg(''), 2500); };
  const run = async (fn, m) => { try { await fn(); if (m) flash(m); } catch (e) { setMsg(''); setErr(e.message); } };

  const saveSettings = (e) => { e.preventDefault(); run(async () => setS(await api('/api/admin/bookings/settings', { method: 'PUT', body: s })), 'Settings saved.'); };
  const saveTime = (e) => { e.preventDefault(); run(async () => {
    const r = await api('/api/admin/bookings/times', { body: time });
    const row = { ...time, id: time.id || r.id, weekday: Number(time.weekday), max_intentions: time.max_intentions || null };
    setTimes((time.id ? times.map((x) => (x.id === time.id ? row : x)) : [...times, row]).sort((a, b) => a.weekday - b.weekday || a.time.localeCompare(b.time))); setTime(null);
  }, 'Mass time saved.'); };
  const delTime = (t) => confirm(`Remove ${DAYS[t.weekday]} ${t12(t.time)}?`) && run(async () => { await api(`/api/admin/bookings/times?id=${t.id}`, { method: 'DELETE' }); setTimes(times.filter((x) => x.id !== t.id)); });
  const saveType = (e) => { e.preventDefault(); run(async () => {
    const r = await api('/api/admin/bookings/types', { body: type });
    const row = { ...type, id: type.id || r.id };
    setTypes(type.id ? types.map((x) => (x.id === type.id ? row : x)) : [...types, row]); setType(null);
  }, 'Saved.'); };
  async function uploadPhoto(file) {
    if (!file) return;
    const form = new FormData(); form.append('kind', 'hall-photo'); form.append('file', file);
    await run(async () => { const r = await api('/api/admin/upload', { form }); setHall((h) => ({ ...h, photo_path: r.path, photo_url: r.url })); });
  }
  const saveHall = (e) => { e.preventDefault(); run(async () => {
    const r = await api('/api/admin/bookings/halls', { body: hall });
    const row = { ...hall, id: hall.id || r.id };
    setHalls(hall.id ? halls.map((x) => (x.id === hall.id ? row : x)) : [...halls, row]); setHall(null);
  }, 'Hall saved.'); };
  const addBlock = (e) => { e.preventDefault(); run(async () => {
    const r = await api('/api/admin/bookings/blocks', { body: block });
    setBlocks([...blocks, { id: r.id, day: block.day, reason: block.reason, hall: halls.find((h) => h.id === Number(block.hall_id))?.name || null }].sort((a, b) => a.day.localeCompare(b.day)));
    setBlock({ day: '', hall_id: '', reason: '' });
  }, 'Date closed.'); };
  const delBlock = (b) => run(async () => { await api(`/api/admin/bookings/blocks?id=${b.id}`, { method: 'DELETE' }); setBlocks(blocks.filter((x) => x.id !== b.id)); });

  return (
    <>
      {msg && <div className="okmsg">{msg}</div>}
      {err && <div className="err">{err}</div>}

      <form className="card" onSubmit={saveSettings}>
        <h2>What members can book</h2>
        <label className="check"><input type="checkbox" checked={s.mass_on} onChange={(e) => setS({ ...s, mass_on: e.target.checked })} /> Mass intentions</label>
        <label className="check"><input type="checkbox" checked={s.prayer_on} onChange={(e) => setS({ ...s, prayer_on: e.target.checked })} /> Prayer requests</label>
        <label className="check"><input type="checkbox" checked={s.hall_on} onChange={(e) => setS({ ...s, hall_on: e.target.checked })} /> Hall booking</label>
        <div className="grid2">
          <div><label>Close intentions (hours before Mass)</label><input type="number" min="0" value={s.cutoff_hours} onChange={(e) => setS({ ...s, cutoff_hours: e.target.value })} /></div>
          <div><label>Intentions can be booked (days ahead)</label><input type="number" min="1" value={s.days_ahead} onChange={(e) => setS({ ...s, days_ahead: e.target.value })} /></div>
          <div><label>Hall: book at least (days before)</label><input type="number" min="0" value={s.hall_min_days} onChange={(e) => setS({ ...s, hall_min_days: e.target.value })} /></div>
          <div><label>Hall: up to (days ahead)</label><input type="number" min="7" value={s.hall_days_ahead} onChange={(e) => setS({ ...s, hall_days_ahead: e.target.value })} /></div>
        </div>
        {accounts.length > 1 && <div className="grid2">
          <div><label>Stipends paid into</label><select value={s.mass_account_id || ''} onChange={(e) => setS({ ...s, mass_account_id: e.target.value })}><option value="">Main account</option>{accounts.map((a) => <option key={a.id} value={a.id}>{a.bank_name} {a.account_number}</option>)}</select></div>
          <div><label>Hall fees paid into</label><select value={s.hall_account_id || ''} onChange={(e) => setS({ ...s, hall_account_id: e.target.value })}><option value="">Main account</option>{accounts.map((a) => <option key={a.id} value={a.id}>{a.bank_name} {a.account_number}</option>)}</select></div>
        </div>}
        {accounts.length === 0 && <p className="small muted">Add the parish bank account under Admin &rarr; Giving &rarr; Setup so members can pay by transfer.</p>}
        <label>Note shown to members</label><input value={s.office_note} onChange={(e) => setS({ ...s, office_note: e.target.value })} />
        <button className="btn" style={{ marginTop: 14 }}>Save settings</button>
      </form>

      <div className="card">
        <h2>Mass times</h2>
        <p className="small muted">Members book intentions for these Masses. Set a limit if the priest can only read a certain number at one Mass.</p>
        <table className="tbl"><tbody>{times.map((t) => (
          <tr key={t.id} style={t.active ? null : { opacity: 0.5 }}><td>{DAYS[t.weekday]}</td><td><b>{t12(t.time)}</b></td><td className="small">{t.label}</td><td className="small muted">{t.max_intentions ? `max ${t.max_intentions}` : ''}</td>
            <td style={{ whiteSpace: 'nowrap' }}><button className="btn ghost sm" onClick={() => setTime({ ...t, max_intentions: t.max_intentions || '', label: t.label || '' })}>Edit</button> <button className="btn ghost sm" onClick={() => delTime(t)}>{'✕'}</button></td></tr>
        ))}</tbody></table>
        {time ? (
          <form onSubmit={saveTime}>
            <div className="grid2">
              <div><label>Day</label><select value={time.weekday} onChange={(e) => setTime({ ...time, weekday: e.target.value })}>{DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select></div>
              <div><label>Time</label><input type="time" value={time.time} onChange={(e) => setTime({ ...time, time: e.target.value })} /></div>
              <div><label>Name (optional)</label><input value={time.label} onChange={(e) => setTime({ ...time, label: e.target.value })} placeholder="e.g. Igbo Mass" /></div>
              <div><label>Most intentions</label><input type="number" min="1" value={time.max_intentions} onChange={(e) => setTime({ ...time, max_intentions: e.target.value })} placeholder="No limit" /></div>
            </div>
            <label className="check"><input type="checkbox" checked={time.active} onChange={(e) => setTime({ ...time, active: e.target.checked })} /> Open for bookings</label>
            <div className="row-actions"><button className="btn">Save</button><button type="button" className="btn ghost" onClick={() => setTime(null)}>Cancel</button></div>
          </form>
        ) : <button className="btn ghost" style={{ marginTop: 10 }} onClick={() => setTime({ weekday: 0, time: '07:00', label: '', max_intentions: '', active: true })}>+ Add a Mass time</button>}
      </div>

      <div className="card">
        <h2>Kinds of intention &amp; stipends</h2>
        <div className="list">{types.map((t) => (
          <div className="row" key={t.id}><div className="grow"><b>{t.name}</b> {!t.active && <span className="badge gray">Hidden</span>}<div className="small muted">{Number(t.stipend) ? `From ${money(t.stipend)}` : 'Free'}</div></div>
            <button className="btn ghost sm" onClick={() => setType({ ...t, description: t.description || '' })}>Edit</button></div>
        ))}</div>
        {type ? (
          <form onSubmit={saveType}>
            <div className="grid2"><div><label>Name</label><input value={type.name} onChange={(e) => setType({ ...type, name: e.target.value })} /></div>
              <div><label>Stipend from (&#8358;)</label><input type="number" min="0" value={type.stipend} onChange={(e) => setType({ ...type, stipend: e.target.value })} /></div></div>
            <label>Description</label><input value={type.description} onChange={(e) => setType({ ...type, description: e.target.value })} />
            <label className="check"><input type="checkbox" checked={type.active} onChange={(e) => setType({ ...type, active: e.target.checked })} /> Show to members</label>
            <div className="row-actions"><button className="btn">Save</button><button type="button" className="btn ghost" onClick={() => setType(null)}>Cancel</button></div>
          </form>
        ) : <button className="btn ghost" onClick={() => setType({ name: '', stipend: 1000, description: '', active: true, sort_order: 100 })}>+ Add a kind</button>}
      </div>

      <div className="card" id="halls">
        <h2>Halls</h2>
        <div className="list">{halls.map((h) => (
          <div className="row" key={h.id}>
            {h.photo_url && <img src={h.photo_url} alt="" style={{ width: 56, height: 40, objectFit: 'cover', borderRadius: 6 }} />}
            <div className="grow"><b>{h.name}</b> {!h.active && <span className="badge gray">Hidden</span>}<div className="small muted">Full day {money(h.price_full)} &middot; half {money(h.price_half)} &middot; deposit {money(h.deposit)}</div></div>
            <button className="btn ghost sm" onClick={() => setHall(h)}>Edit</button>
          </div>
        ))}</div>
        {hall ? (
          <form onSubmit={saveHall}>
            <div className="grid2"><div><label>Name</label><input value={hall.name} onChange={(e) => setHall({ ...hall, name: e.target.value })} placeholder="e.g. Parish Hall" /></div>
              <div><label>Capacity (guests)</label><input type="number" value={hall.capacity} onChange={(e) => setHall({ ...hall, capacity: e.target.value })} /></div>
              <div><label>Full day price (&#8358;)</label><input type="number" min="0" value={hall.price_full} onChange={(e) => setHall({ ...hall, price_full: e.target.value })} /></div>
              <div><label>Half day price (&#8358;)</label><input type="number" min="0" value={hall.price_half} onChange={(e) => setHall({ ...hall, price_half: e.target.value })} placeholder="Blank = full day only" /></div>
              <div><label>Deposit to secure a date (&#8358;)</label><input type="number" min="0" value={hall.deposit} onChange={(e) => setHall({ ...hall, deposit: e.target.value })} placeholder="Blank = pay in full" /></div>
              <div><label>Photo</label><input type="file" accept="image/*" onChange={(e) => uploadPhoto(e.target.files?.[0])} /></div></div>
            {hall.photo_url && <img src={hall.photo_url} alt="" style={{ maxWidth: 220, borderRadius: 10, marginTop: 8 }} />}
            <label>Description</label><input value={hall.description} onChange={(e) => setHall({ ...hall, description: e.target.value })} placeholder="e.g. Air-conditioned, 300 chairs, stage and toilets" />
            <label>Rules</label><textarea rows={4} value={hall.rules} onChange={(e) => setHall({ ...hall, rules: e.target.value })} placeholder={'e.g. No alcohol inside the church premises.\nThe hall must be vacated by 10 pm.'} />
            <label className="check"><input type="checkbox" checked={hall.active} onChange={(e) => setHall({ ...hall, active: e.target.checked })} /> Members can book it</label>
            <div className="row-actions"><button className="btn">Save hall</button><button type="button" className="btn ghost" onClick={() => setHall(null)}>Cancel</button></div>
          </form>
        ) : <button className="btn ghost" onClick={() => setHall({ name: '', capacity: '', description: '', rules: '', price_full: '', price_half: '', deposit: '', active: true, sort_order: 100 })}>+ Add a hall</button>}

        <h3 style={{ marginTop: 18 }}>Closed dates</h3>
        <p className="small muted">Dates members cannot book (parish events, Holy Week, repairs).</p>
        {blocks.length > 0 && <div className="list">{blocks.map((b) => (
          <div className="row" key={b.id}><div className="grow"><b>{b.day}</b> <span className="small muted">{b.hall || 'All halls'}{b.reason ? ` · ${b.reason}` : ''}</span></div><button className="btn ghost sm" onClick={() => delBlock(b)}>Reopen</button></div>
        ))}</div>}
        <form onSubmit={addBlock} className="grid2">
          <div><label>Date</label><input type="date" value={block.day} onChange={(e) => setBlock({ ...block, day: e.target.value })} /></div>
          <div><label>Hall</label><select value={block.hall_id} onChange={(e) => setBlock({ ...block, hall_id: e.target.value })}><option value="">All halls</option>{halls.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}</select></div>
          <div style={{ gridColumn: '1 / -1' }}><label>Reason (optional)</label><input value={block.reason} onChange={(e) => setBlock({ ...block, reason: e.target.value })} placeholder="e.g. Parish harvest" /></div>
          <div><button className="btn ghost">Close this date</button></div>
        </form>
      </div>
    </>
  );
}
