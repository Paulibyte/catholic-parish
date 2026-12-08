'use client';
import { useEffect, useState } from 'react';
import { api } from '../api';

const STATUS = { success: 'Paid', confirmed: 'Confirmed', reported: 'Check bank', pending: 'Started', failed: 'Failed', rejected: 'Rejected' };

export default function SupportSettings({ support, paystack, totals, donations }) {
  const [s, setS] = useState(support);
  const [keys, setKeys] = useState({ public_key: paystack.public_key || '', secret_key: '' });
  const [list, setList] = useState(donations);
  const [msg, setMsg] = useState(''); const [err, setErr] = useState('');
  const [origin, setOrigin] = useState('https://your-domain');
  useEffect(() => setOrigin(window.location.origin), []);
  const flash = (m) => { setErr(''); setMsg(m); setTimeout(() => setMsg(''), 2500); };

  async function saveSupport(e) {
    e.preventDefault();
    try { await api('/api/super/settings', { method: 'PUT', body: { section: 'support', ...s } }); flash('Appeal and bank details saved.'); } catch (e) { setErr(e.message); }
  }
  async function saveKeys(e) {
    e.preventDefault();
    try { await api('/api/super/settings', { method: 'PUT', body: { section: 'paystack', ...keys } }); location.reload(); } catch (e) { setErr(e.message); }
  }
  async function clearKeys() {
    if (!confirm('Remove the Paystack keys? Online giving will stop until new keys are added.')) return;
    await api('/api/super/settings', { method: 'PUT', body: { section: 'paystack', clear: true } }); location.reload();
  }
  async function act(id, action) {
    try { const r = await api('/api/super/donations', { method: 'PATCH', body: { id, action } }); setList(list.map((d) => (d.id === id ? { ...d, status: r.status } : d))); }
    catch (e) { setErr(e.message); }
  }

  return (
    <>
      <div className="grid2" style={{ marginBottom: 14 }}>
        <div className="tile"><div className="muted small">Received (all time)</div><div className="n" style={{ fontSize: '1.3rem' }}>{totals.total}</div></div>
        <div className="tile"><div className="muted small">This month</div><div className="n" style={{ fontSize: '1.3rem' }}>{totals.month}</div></div>
      </div>

      <form className="card" onSubmit={saveSupport}>
        <h2>Donation appeal</h2>
        <label className="check"><input type="checkbox" checked={s.enabled} onChange={(e) => setS({ ...s, enabled: e.target.checked })} /> Show the Donate button to members</label>
        <label>Button title</label><input value={s.title} onChange={(e) => setS({ ...s, title: e.target.value })} />
        <label>Appeal message</label><textarea value={s.appeal} onChange={(e) => setS({ ...s, appeal: e.target.value })} />
        <h3 style={{ marginTop: 16 }}>Bank transfer</h3>
        <label>Bank</label><input value={s.bank_name} onChange={(e) => setS({ ...s, bank_name: e.target.value })} placeholder="e.g. First Bank" />
        <label>Account number</label><input inputMode="numeric" value={s.account_number} onChange={(e) => setS({ ...s, account_number: e.target.value })} placeholder="10-digit account number" />
        <label>Account name</label><input value={s.account_name} onChange={(e) => setS({ ...s, account_name: e.target.value })} />
        <button className="btn" style={{ marginTop: 14 }}>Save appeal &amp; bank details</button>
      </form>

      <form className="card" onSubmit={saveKeys}>
        <h2>Paystack</h2>
        {paystack.mode
          ? <p className="small">Status: <span className="badge">{paystack.mode} mode</span> &middot; secret key {paystack.secret_masked}</p>
          : <p className="small muted">Not connected. Get your keys from Paystack Dashboard &rarr; Settings &rarr; API Keys &amp; Webhooks.</p>}
        {paystack.broken && <p className="err">The saved secret key can no longer be read (the server secret changed). Please enter it again.</p>}
        <label>Public key</label><input value={keys.public_key} onChange={(e) => setKeys({ ...keys, public_key: e.target.value.trim() })} placeholder="pk_live_..." />
        <label>Secret key</label><input type="password" autoComplete="off" value={keys.secret_key} onChange={(e) => setKeys({ ...keys, secret_key: e.target.value.trim() })} placeholder={paystack.mode ? 'Leave blank to keep the saved key' : 'sk_live_...'} />
        <p className="small muted" style={{ marginTop: 6 }}>The secret key is stored encrypted and never shown again. In Paystack, set the Webhook URL to <b>{origin}/api/paystack/webhook</b>.</p>
        <div className="row-actions"><button className="btn">Save keys</button>{paystack.mode && <button type="button" className="btn danger" onClick={clearKeys}>Remove keys</button>}</div>
      </form>

      <h2>Donations {totals.awaiting > 0 && <span className="badge warn">{totals.awaiting} to confirm</span>}</h2>
      <div className="card" style={{ padding: 8, overflowX: 'auto' }}>
        <table className="tbl">
          <thead><tr><th>Donor</th><th>Amount</th><th>Status</th></tr></thead>
          <tbody>
            {list.map((d) => (
              <tr key={d.id}>
                <td><b>{d.donor_name || '—'}</b><div className="muted small">{d.parish} &middot; {d.created_at}</div>
                  <div className="muted small">{d.method === 'paystack' ? 'Paystack' : 'Bank transfer'} &middot; {d.reference}{d.note ? ` · "${d.note}"` : ''}</div></td>
                <td><b>{d.amount}</b></td>
                <td>
                  <span className={`badge ${d.status === 'reported' ? 'warn' : ['success', 'confirmed'].includes(d.status) ? '' : 'gray'}`}>{STATUS[d.status]}</span>
                  {d.status === 'reported' && <div className="row-actions" style={{ marginTop: 6 }}>
                    <button className="btn sm" onClick={() => act(d.id, 'confirm')}>Confirm</button>
                    <button className="btn danger sm" onClick={() => act(d.id, 'reject')}>Reject</button></div>}
                  {d.method === 'paystack' && d.status === 'pending' && <div style={{ marginTop: 6 }}><button className="btn ghost sm" onClick={() => act(d.id, 'recheck')}>Re-check</button></div>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!list.length && <p className="muted" style={{ padding: 8 }}>No donations yet.</p>}
      </div>
      {msg && <div className="okmsg">{msg}</div>}{err && <div className="err">{err}</div>}
    </>
  );
}
