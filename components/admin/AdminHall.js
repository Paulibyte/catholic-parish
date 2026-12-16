'use client';
import { useState } from 'react';
import { api } from '../api';

function Booking({ b, children }) {
  return (
    <div className="row" style={{ display: 'block' }}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
        <div className="grow">
          <b>{b.when}</b> <span className="small muted">{b.hall}</span>
          <div>{b.event}{b.guests ? <span className="small muted"> &middot; {b.guests} guests</span> : null}</div>
          <div className="small">{b.contact}{b.phone ? <> &middot; <a href={`tel:${b.phone}`}>{b.phone}</a></> : null}</div>
          {b.notes && <div className="small muted">&ldquo;{b.notes}&rdquo;</div>}
          {b.price && <div className="small">Price {b.price} &middot; paid {b.paid}{b.balance > 0 ? ` · balance ₦${b.balance.toLocaleString()}` : ''}</div>}
          {b.note && <div className="small muted"><i>Note: {b.note}</i></div>}
        </div>
        <span className={`badge ${b.status === 'confirmed' ? '' : b.status === 'requested' || b.awaiting ? 'warn' : 'gray'}`}>{b.awaiting ? 'Payment to confirm' : b.statusLabel}</span>
      </div>
      {children}
    </div>
  );
}

export default function AdminHall({ requests, bookings }) {
  const [err, setErr] = useState(''); const [open, setOpen] = useState(null); const [f, setF] = useState({});
  const send = async (body) => { setErr(''); try { await api('/api/admin/bookings/hall', { method: 'PATCH', body }); location.reload(); } catch (e) { setErr(e.message); } };
  const reject = (b) => { const note = prompt('Reason (the member will see this):', 'The hall is not available on that date.'); if (note !== null) send({ id: b.id, action: 'reject', note }); };
  const cancel = (b) => { const note = prompt('Cancel this booking? Reason for the member:', ''); if (note !== null) send({ id: b.id, action: 'cancel', note }); };

  return (
    <>
      {err && <div className="err">{err}</div>}
      <h2>Requests {requests.length > 0 && <span className="badge warn">{requests.length}</span>}</h2>
      {requests.length ? <div className="list">{requests.map((b) => (
        <Booking key={b.id} b={b}>
          {open === `a${b.id}` ? (
            <div className="grid2" style={{ marginTop: 8 }}>
              <div><label>Price (&#8358;)</label><input type="number" min="0" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /></div>
              <div><label>Deposit to secure (&#8358;)</label><input type="number" min="0" value={f.deposit} onChange={(e) => setF({ ...f, deposit: e.target.value })} placeholder="Leave blank = full price" /></div>
              <div style={{ gridColumn: '1 / -1' }}><label>Note to the member (optional)</label><input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="e.g. Cleaning fee included. Hall must be vacated by 10 pm." /></div>
              <div className="row-actions" style={{ gridColumn: '1 / -1', marginTop: 0 }}><button className="btn sm" onClick={() => send({ id: b.id, action: 'approve', ...f })}>Approve</button><button className="btn ghost sm" onClick={() => setOpen(null)}>Close</button></div>
            </div>
          ) : (
            <div className="row-actions" style={{ marginTop: 8 }}>
              <button className="btn sm" onClick={() => { setOpen(`a${b.id}`); setF({ price: b.suggested, deposit: b.suggestedDeposit, note: '' }); }}>Approve&hellip;</button>
              <button className="btn danger sm" onClick={() => reject(b)}>Decline</button>
            </div>
          )}
        </Booking>
      ))}</div> : <p className="small muted">No requests waiting.</p>}

      <h2>Bookings</h2>
      {bookings.length ? <div className="list">{bookings.map((b) => (
        <Booking key={b.id} b={b}>
          {['approved', 'confirmed'].includes(b.status) && <div className="row-actions" style={{ marginTop: 8 }}>
            {b.balance > 0 && <button className="btn ghost sm" onClick={() => { setOpen(`p${b.id}`); setF({ amount: b.balance, method: 'cash' }); }}>Record payment</button>}
            {b.status === 'confirmed' && <button className="btn ghost sm" onClick={() => send({ id: b.id, action: 'complete' })}>Mark done</button>}
            <button className="btn danger sm" onClick={() => cancel(b)}>Cancel</button>
          </div>}
          {open === `p${b.id}` && <div className="grid2" style={{ marginTop: 8 }}>
            <div><label>Amount (&#8358;)</label><input type="number" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></div>
            <div><label>Paid by</label><select value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })}><option value="cash">Cash</option><option value="pos">POS</option><option value="cheque">Cheque</option><option value="transfer">Transfer</option></select></div>
            <div className="row-actions" style={{ gridColumn: '1 / -1', marginTop: 0 }}><button className="btn sm" onClick={() => send({ id: b.id, action: 'paid', ...f })}>Save &amp; issue receipt</button><button className="btn ghost sm" onClick={() => setOpen(null)}>Close</button></div>
          </div>}
        </Booking>
      ))}</div> : <p className="small muted">Nothing here.</p>}
    </>
  );
}
