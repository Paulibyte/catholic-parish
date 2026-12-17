'use client';
import { useState } from 'react';
import { api } from '../api';

export default function ShopOrderActions({ id, status, fulfil, payAtOffice, total, reported }) {
  const [err, setErr] = useState(''); const [method, setMethod] = useState('cash');
  const go = async (body, ask) => { if (ask && !confirm(ask)) return; setErr(''); try { await api('/api/admin/shop/orders', { method: 'PATCH', body: { id, ...body } }); location.reload(); } catch (e) { setErr(e.message); } };
  const cancel = () => { const note = prompt('Reason for cancelling (the customer will see this):', ''); if (note !== null) go({ action: 'cancel', note }); };
  return (
    <div className="card">
      {err && <div className="err">{err}</div>}
      {status === 'unpaid' && !reported && <>
        <p className="small" style={{ marginTop: 0 }}>{payAtOffice ? 'The customer will pay when collecting.' : 'Not paid yet.'} Record payment received at the office:</p>
        <div className="row-actions" style={{ marginTop: 0 }}>
          <select value={method} onChange={(e) => setMethod(e.target.value)} style={{ width: 'auto' }}><option value="cash">Cash</option><option value="pos">POS</option><option value="transfer">Transfer</option></select>
          <button className="btn sm" onClick={() => go({ action: 'paid', method, collected: true }, `Record ${total} received and the items collected?`)}>Paid &amp; collected</button>
          <button className="btn ghost sm" onClick={() => go({ action: 'paid', method }, `Record ${total} received?`)}>Paid only</button>
        </div>
      </>}
      {status === 'paid' && <button className="btn" onClick={() => { const note = prompt(fulfil === 'delivery' ? 'Note for the customer (e.g. rider name and phone):' : 'Note for the customer (optional):', ''); if (note !== null) go({ action: 'ready', note }); }}>{fulfil === 'delivery' ? 'Mark sent for delivery' : 'Mark ready for pickup'}</button>}
      {['paid', 'ready'].includes(status) && <button className="btn ghost" style={{ marginLeft: 8 }} onClick={() => go({ action: 'complete' }, fulfil === 'delivery' ? 'Mark as delivered?' : 'Mark as collected?')}>{fulfil === 'delivery' ? 'Delivered' : 'Collected'}</button>}
      {!['completed', 'cancelled'].includes(status) && <div style={{ marginTop: 12 }}><button className="btn danger sm" onClick={cancel}>Cancel order</button> <span className="small muted">Items go back into stock.</span></div>}
      {['completed', 'cancelled'].includes(status) && <p className="small muted" style={{ margin: 0 }}>Nothing more to do.</p>}
    </div>
  );
}
