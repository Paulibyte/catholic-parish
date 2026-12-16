'use client';
import { useState } from 'react';
import { api } from './api';
import PayPanel from './PayPanel';

export default function MyBookings({ intentions, halls, pay, email }) {
  const [open, setOpen] = useState(null);
  const [msg, setMsg] = useState(''); const [err, setErr] = useState('');
  const cancel = async (kind, id) => {
    if (!confirm('Cancel this booking?')) return;
    try { await api('/api/book/cancel', { body: { kind, id } }); location.reload(); } catch (e) { setErr(e.message); }
  };
  const done = (r) => { setOpen(null); setMsg(r?.reported ? 'Thank you! The parish will confirm your transfer and notify you.' : 'Done.'); setTimeout(() => location.reload(), 1800); };

  return (
    <>
      {msg && <div className="okmsg">{msg}</div>}
      {err && <div className="err">{err}</div>}
      <div className="section-label">Mass intentions</div>
      {intentions.length ? <div className="list">
        {intentions.map((m) => (
          <div className="row" key={m.id} style={{ display: 'block' }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <div className="grow">
                <b>{m.when}</b> <span className="small muted">{m.type}</span>
                <div className="small">&ldquo;{m.intention}&rdquo;</div>
                {m.amount && <div className="small muted">{m.amount}</div>}
              </div>
              <span className={`badge ${m.status === 'booked' || m.status === 'read' ? '' : m.status === 'awaiting' ? 'warn' : 'gray'}`}>{m.statusLabel}</span>
            </div>
            {m.canPay && <div className="row-actions" style={{ marginTop: 8 }}>
              <button className="btn sm" onClick={() => setOpen(`i${m.id}`)}>Pay stipend</button>
              <button className="btn ghost sm" onClick={() => cancel('intention', m.id)}>Cancel</button>
            </div>}
            {open === `i${m.id}` && <div style={{ marginTop: 6 }}><PayPanel {...pay.mass} amount={m.amountNum} email={email} label="Pay" onSubmit={(p) => api('/api/book/pay', { body: { kind: 'intention', id: m.id, ...p } })} onDone={done} /></div>}
          </div>
        ))}
      </div> : <p className="small muted">No Mass intentions yet.</p>}

      <div className="section-label">Hall bookings</div>
      {halls.length ? <div className="list">
        {halls.map((h) => (
          <div className="row" key={h.id} style={{ display: 'block' }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <div className="grow">
                <b>{h.when}</b> <span className="small muted">{h.hall}</span>
                <div className="small">{h.event}</div>
                {h.price && <div className="small muted">Price {h.price}{h.deposit ? ` · deposit ${h.deposit}` : ''} &middot; paid {h.paid}</div>}
                {h.note && <div className="small" style={{ marginTop: 4 }}><i>Parish office: {h.note}</i></div>}
              </div>
              <span className={`badge ${h.status === 'confirmed' || h.status === 'completed' ? '' : h.status === 'approved' ? 'warn' : 'gray'}`}>{h.statusLabel}</span>
            </div>
            <div className="row-actions" style={{ marginTop: 8 }}>
              {h.balanceNum > 0 && ['approved', 'confirmed'].includes(h.status) && <button className="btn sm" onClick={() => setOpen(`h${h.id}`)}>{h.status === 'approved' ? 'Pay to secure the date' : 'Pay balance'}</button>}
              {h.canCancel && <button className="btn ghost sm" onClick={() => cancel('hall', h.id)}>Cancel</button>}
            </div>
            {open === `h${h.id}` && <div style={{ marginTop: 6 }}><PayPanel {...pay.hall} amount={h.status === 'approved' && h.depositNum ? h.depositNum : h.balanceNum} min={h.status === 'approved' && h.depositNum ? Math.min(h.depositNum, h.balanceNum) : 1} max={h.balanceNum} editable email={email}
              label="Pay" onSubmit={(p) => api('/api/book/pay', { body: { kind: 'hall', id: h.id, ...p } })} onDone={done} /></div>}
          </div>
        ))}
      </div> : <p className="small muted">No hall bookings yet.</p>}
    </>
  );
}
