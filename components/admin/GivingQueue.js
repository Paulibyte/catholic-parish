'use client';
import { useState } from 'react';
import { api } from '../api';

export default function GivingQueue({ queue: q0, recent: r0 }) {
  const [queue, setQueue] = useState(q0);
  const [recent, setRecent] = useState(r0);
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(0);

  async function act(g, action) {
    let reason;
    if (action === 'reject') {
      reason = prompt('Why can this transfer not be confirmed? The member will see this.', 'We could not find this transfer in the parish account.');
      if (reason === null) return;
    }
    if (action === 'confirm' && !confirm(`Confirm ${g.amount} from ${g.donor} has entered the parish account?`)) return;
    setErr(''); setBusy(g.id);
    try {
      const r = await api('/api/admin/giving/gifts', { method: 'PATCH', body: { id: g.id, action, reason } });
      const upd = { ...g, status: r.status, statusLabel: r.status === 'paid' ? 'Received' : r.status === 'rejected' ? 'Not confirmed' : g.statusLabel, receipt: r.receipt_no, reason: r.reject_reason };
      if (action === 'recheck') setRecent(recent.map((x) => (x.id === g.id ? upd : x)));
      else { setQueue(queue.filter((x) => x.id !== g.id)); setRecent([upd, ...recent]); }
    } catch (e) { setErr(e.message); } finally { setBusy(0); }
  }

  return (
    <>
      <h2>Transfers to confirm {queue.length > 0 && <span className="badge warn">{queue.length}</span>}</h2>
      {err && <div className="err">{err}</div>}
      {queue.length === 0 ? <p className="muted small">No transfers waiting. When members report a transfer it appears here for you to check against the bank statement.</p> : (
        <div className="list">
          {queue.map((g) => (
            <div className="row" key={g.id} style={{ alignItems: 'flex-start' }}>
              <div className="grow">
                <b>{g.amount}</b> &middot; {g.fund}
                <div className="small"><b>{g.donor}</b>{g.phone ? ` · ${g.phone}` : ''}</div>
                <div className="muted small">Reported {g.at}{g.note ? ` · “${g.note}”` : ''}</div>
                {g.proof && <a className="small" href={g.proof} target="_blank" rel="noreferrer">{g.proofPdf ? 'Open transfer receipt (PDF)' : <img src={g.proof} alt="Transfer receipt" style={{ maxWidth: 160, maxHeight: 160, borderRadius: 8, marginTop: 6, border: '1px solid var(--line)' }} />}</a>}
                <div className="row-actions" style={{ marginTop: 8 }}>
                  <button className="btn sm" disabled={busy === g.id} onClick={() => act(g, 'confirm')}>Confirm received</button>
                  <button className="btn danger sm" disabled={busy === g.id} onClick={() => act(g, 'reject')}>Not found</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <h2>Recent payments</h2>
      <div className="card" style={{ padding: 8, overflowX: 'auto' }}>
        <table className="tbl">
          <thead><tr><th>Giver</th><th>For</th><th>Amount</th><th>Status</th></tr></thead>
          <tbody>
            {recent.map((g) => (
              <tr key={g.id}>
                <td><b>{g.donor}</b><div className="muted small">{g.at}</div></td>
                <td>{g.fund}<div className="muted small">{g.method}</div></td>
                <td><b>{g.amount}</b></td>
                <td>
                  {g.status === 'paid'
                    ? <a href={`/app/give/receipt/${g.id}`} className="badge">{g.receipt}</a>
                    : <span className={`badge ${g.status === 'rejected' ? 'warn' : 'gray'}`}>{g.statusLabel}</span>}
                  {g.rawMethod === 'paystack' && g.status === 'pending' && <div style={{ marginTop: 6 }}><button className="btn ghost sm" disabled={busy === g.id} onClick={() => act(g, 'recheck')}>Check with Paystack</button></div>}
                </td>
              </tr>
            ))}
            {!recent.length && <tr><td colSpan={4} className="muted small">No payments yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
