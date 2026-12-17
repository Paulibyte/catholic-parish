'use client';
import { useState } from 'react';
import { api } from './api';
import PayPanel from './PayPanel';

export default function OrderActions({ id, total, pay, email, payAtOffice }) {
  const [open, setOpen] = useState(!payAtOffice);
  const [err, setErr] = useState('');
  const cancel = async () => { if (!confirm('Cancel this order?')) return; try { await api('/api/shop/cancel', { body: { id } }); location.reload(); } catch (e) { setErr(e.message); } };
  return (
    <div className="card">
      {err && <div className="err">{err}</div>}
      {open ? <PayPanel paystack={pay.paystack} account={pay.account} amount={total} email={email} label="Pay" onSubmit={(p) => api('/api/shop/pay', { body: { id, ...p } })} onDone={() => location.reload()} />
        : <button className="btn" onClick={() => setOpen(true)}>Pay now instead</button>}
      <button className="btn ghost sm" style={{ marginTop: 10 }} onClick={cancel}>Cancel order</button>
    </div>
  );
}
