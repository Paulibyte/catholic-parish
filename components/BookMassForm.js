'use client';
import { useEffect, useState } from 'react';
import { api } from './api';
import PayPanel from './PayPanel';

const fmt = (k) => `₦${(Number(k) / 100).toLocaleString()}`;
const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function t12(t) { const [h, m] = t.split(':').map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; }
const addDays = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86400e3).toISOString().slice(0, 10);

export default function BookMassForm({ types, today, maxDate, pay, user }) {
  const [typeId, setTypeId] = useState(types[0]?.id);
  const type = types.find((t) => t.id === typeId) || types[0];
  const [date, setDate] = useState(today);
  const [masses, setMasses] = useState(null);
  const [time, setTime] = useState('');
  const [intention, setIntention] = useState('');
  const [by, setBy] = useState(user.name);
  const [step, setStep] = useState(1);
  const [err, setErr] = useState(''); const [done, setDone] = useState(null);

  useEffect(() => {
    setMasses(null); setTime('');
    fetch(`/api/book/masses?date=${date}`).then((r) => r.json()).then((r) => setMasses(Array.isArray(r) ? r : [])).catch(() => setMasses([]));
  }, [date]);

  const quick = Array.from({ length: 14 }, (_, i) => addDays(today, i)).filter((d) => d <= maxDate);
  const label = (d) => { const x = new Date(`${d}T12:00:00Z`); return d === today ? 'Today' : d === addDays(today, 1) ? 'Tomorrow' : `${DAY[x.getUTCDay()]} ${x.getUTCDate()} ${MON[x.getUTCMonth()]}`; };
  const hint = { Thanksgiving: 'e.g. Thanksgiving for God’s protection over the Okafor family', 'Repose of the soul': 'e.g. For the repose of the soul of Late Mr Peter Okeke', 'Special intention': 'e.g. For success in my exams', Birthday: 'e.g. 50th birthday of Mrs Grace Nwosu', 'Wedding anniversary': 'e.g. 10th wedding anniversary of Mr & Mrs Eze' }[type?.name] || 'Write the intention as it should be read at Mass';
  const free = !Number(type?.stipend_kobo);

  async function next() {
    setErr('');
    if (!time) return setErr('Choose a Mass.');
    if (intention.trim().length < 3) return setErr('Write the intention.');
    if (free) {
      try { const r = await api('/api/book/intention', { body: { type_id: type.id, date, time, intention, requested_by: by } }); setDone(r); } catch (e) { setErr(e.message); }
      return;
    }
    setStep(2);
  }
  const submit = (p) => api('/api/book/intention', { body: { type_id: type.id, date, time, intention, requested_by: by, ...p } });

  if (done) return (
    <div className="card">
      <p className="okmsg">{done.reported ? 'Thank you! Your intention will be booked once the parish confirms the transfer. You will get a notification.' : 'Your Mass intention is booked. Thank you!'}</p>
      <div className="row-actions"><a className="btn" href="/app/book/mine">My bookings</a><a className="btn ghost" href="/app/book/mass">Book another</a></div>
    </div>
  );

  const m = masses?.find((x) => x.time === time);
  return (
    <div className="card">
      {step === 1 ? <>
        <label style={{ marginTop: 0 }}>Kind of intention</label>
        <div className="chips">{types.map((t) => <button key={t.id} type="button" className={`chip ${t.id === type.id ? 'on' : ''}`} onClick={() => setTypeId(t.id)}>{t.name}</button>)}</div>
        <p className="small muted" style={{ margin: '8px 2px 0' }}>{type.description ? `${type.description} ` : ''}{free ? 'No stipend needed.' : `Stipend from ${fmt(type.stipend_kobo)}.`}</p>

        <label>Date</label>
        <div className="tabs">{quick.map((d) => <button key={d} type="button" className={`chip ${d === date ? 'on' : ''}`} onClick={() => setDate(d)}>{label(d)}</button>)}</div>
        <input type="date" value={date} min={today} max={maxDate} onChange={(e) => e.target.value && setDate(e.target.value)} />

        <label>Mass</label>
        {masses === null ? <p className="small muted">Loading Masses&hellip;</p> : masses.length === 0 ? <p className="small muted">No Mass is scheduled for this day. Choose another day.</p> : (
          <div className="chips">
            {masses.map((x) => (
              <button key={x.time} type="button" disabled={x.closed || x.full} className={`chip ${x.time === time ? 'on' : ''}`} onClick={() => setTime(x.time)} style={x.closed || x.full ? { opacity: 0.45 } : null}>
                {t12(x.time)}{x.label ? ` · ${x.label}` : ''}{x.closed ? ' (closed)' : x.full ? ' (full)' : x.left !== null && x.left <= 3 ? ` (${x.left} left)` : ''}
              </button>
            ))}
          </div>
        )}

        <label>Intention</label>
        <textarea value={intention} onChange={(e) => setIntention(e.target.value)} maxLength={300} rows={3} placeholder={hint} />
        <label>Requested by</label>
        <input value={by} onChange={(e) => setBy(e.target.value)} placeholder="Your name or your family's" />
        {err && <div className="err">{err}</div>}
        <button type="button" className="btn block" style={{ marginTop: 14 }} onClick={next}>{free ? 'Book intention' : 'Continue to payment'}</button>
      </> : <>
        <div className="bank" style={{ marginBottom: 6 }}>
          <b>{type.name}</b> &middot; {label(date)}, {t12(time)}{m?.label ? ` (${m.label})` : ''}
          <div className="small" style={{ marginTop: 4 }}>&ldquo;{intention}&rdquo;</div>
          <div className="small muted">Requested by {by}</div>
          <button type="button" className="btn ghost sm" style={{ marginTop: 8 }} onClick={() => setStep(1)}>Change</button>
        </div>
        <PayPanel paystack={pay.paystack} account={pay.account} amount={Number(type.stipend_kobo) / 100} min={Number(type.stipend_kobo) / 100} max={500000} editable email={user.email}
          label="Pay stipend" onSubmit={submit} onDone={setDone} />
        <p className="small muted" style={{ marginTop: 10 }}>You may give more than the stipend if you wish.</p>
      </>}
    </div>
  );
}
