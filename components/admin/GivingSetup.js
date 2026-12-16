'use client';
import { useEffect, useState } from 'react';
import { api } from '../api';

const KINDS = [['free', 'Any time, any amount (offerings, donations)'], ['monthly', 'Monthly (e.g. tithe)'], ['yearly', 'Yearly (e.g. AMC / annual dues)']];
const blankFund = { name: '', kind: 'free', amount: '', description: '', account_id: '', active: true, sort_order: 100 };
const blankAcc = { bank_name: '', account_number: '', account_name: '', note: '' };

export default function GivingSetup({ canKeys, parishId, paystack, receiptPrefix, accounts: a0, funds: f0 }) {
  const [keys, setKeys] = useState({ public_key: paystack.public_key, secret_key: '' });
  const [prefix, setPrefix] = useState(receiptPrefix);
  const [accounts, setAccounts] = useState(a0);
  const [acc, setAcc] = useState(blankAcc);
  const [funds, setFunds] = useState(f0);
  const [fund, setFund] = useState(null);
  const [msg, setMsg] = useState(''); const [err, setErr] = useState('');
  const [origin, setOrigin] = useState('https://your-domain');
  useEffect(() => setOrigin(window.location.origin), []);
  const flash = (m) => { setErr(''); setMsg(m); setTimeout(() => setMsg(''), 2500); };
  const fail = (e) => { setMsg(''); setErr(e.message); };

  async function saveKeys(e) {
    e.preventDefault();
    try { await api('/api/admin/giving/settings', { method: 'PUT', body: { ...keys, receipt_prefix: prefix } }); location.reload(); } catch (e) { fail(e); }
  }
  async function clearKeys() {
    if (!confirm('Remove the parish Paystack keys? Members will only be able to pay by transfer until new keys are added.')) return;
    try { await api('/api/admin/giving/settings', { method: 'PUT', body: { clear: true } }); location.reload(); } catch (e) { fail(e); }
  }
  async function saveAcc(e) {
    e.preventDefault();
    try {
      const r = await api('/api/admin/giving/accounts', { body: acc });
      setAccounts(acc.id ? accounts.map((x) => (x.id === acc.id ? acc : x)) : [...accounts, { ...acc, id: r.id }]);
      setAcc(blankAcc); flash('Account saved.');
    } catch (e) { fail(e); }
  }
  async function removeAcc(a) {
    if (!confirm(`Remove ${a.bank_name} ${a.account_number}? Members will no longer see it.`)) return;
    try { await api(`/api/admin/giving/accounts?id=${a.id}`, { method: 'DELETE' }); setAccounts(accounts.filter((x) => x.id !== a.id)); setFunds(funds.map((f) => (f.account_id === a.id ? { ...f, account_id: null } : f))); } catch (e) { fail(e); }
  }
  async function saveFund(e) {
    e.preventDefault();
    try {
      const body = { ...fund, amount: fund.amount === '' ? null : fund.amount, account_id: fund.account_id ? Number(fund.account_id) : null };
      const r = await api('/api/admin/giving/funds', { body });
      const row = { ...body, id: fund.id || r.id, amount: fund.amount };
      setFunds((fund.id ? funds.map((x) => (x.id === fund.id ? row : x)) : [...funds, row]).sort((a, b) => a.sort_order - b.sort_order || a.id - b.id));
      setFund(null); flash('Fund saved.');
    } catch (e) { fail(e); }
  }
  const accName = (id) => { const a = accounts.find((x) => x.id === id); return a ? `${a.bank_name} ${a.account_number}` : 'Main account'; };

  return (
    <>
      {msg && <div className="okmsg">{msg}</div>}
      {err && <div className="err">{err}</div>}

      <div className="card">
        <h2>Parish bank accounts</h2>
        <p className="small muted">Members see these when they choose to pay by transfer. The first one is the main account; any fund can be pointed to a different account below.</p>
        {accounts.length > 0 && <div className="list">
          {accounts.map((a) => (
            <div className="row" key={a.id}>
              <div className="grow"><b>{a.account_number}</b> &middot; {a.bank_name}<div className="muted small">{a.account_name}{a.note ? ` · ${a.note}` : ''}</div></div>
              <button className="btn ghost sm" onClick={() => setAcc(a)}>Edit</button>
              <button className="btn danger sm" onClick={() => removeAcc(a)}>Remove</button>
            </div>
          ))}
        </div>}
        <form onSubmit={saveAcc}>
          <h3 style={{ marginTop: 6 }}>{acc.id ? 'Edit account' : 'Add an account'}</h3>
          <label>Bank</label><input value={acc.bank_name} onChange={(e) => setAcc({ ...acc, bank_name: e.target.value })} placeholder="e.g. First Bank" />
          <label>Account number</label><input inputMode="numeric" maxLength={10} value={acc.account_number} onChange={(e) => setAcc({ ...acc, account_number: e.target.value.replace(/\D/g, '') })} placeholder="10 digits" />
          <label>Account name</label><input value={acc.account_name} onChange={(e) => setAcc({ ...acc, account_name: e.target.value })} placeholder="e.g. Holy Trinity Catholic Church Awaka" />
          <label>Label (optional)</label><input value={acc.note} onChange={(e) => setAcc({ ...acc, note: e.target.value })} placeholder="e.g. Building project account" />
          <div className="row-actions"><button className="btn">{acc.id ? 'Save account' : 'Add account'}</button>{acc.id && <button type="button" className="btn ghost" onClick={() => setAcc(blankAcc)}>Cancel</button>}</div>
        </form>
      </div>

      <div className="card">
        <h2>Funds</h2>
        <p className="small muted">What members can give for. Yearly and monthly funds track who has paid for each year or month (good for AMC and tithe). Set an amount for fixed dues like AMC.</p>
        <div className="list">
          {funds.map((f) => (
            <div className="row" key={f.id}>
              <div className="grow"><b>{f.name}</b> {!f.active && <span className="badge gray">Hidden</span>}
                <div className="muted small">{KINDS.find((k) => k[0] === f.kind)[1].split(' (')[0]}{f.amount ? ` · ₦${Number(f.amount).toLocaleString()}` : ''} &middot; {accName(f.account_id)}</div></div>
              <button className="btn ghost sm" onClick={() => setFund({ ...f, account_id: f.account_id || '' })}>Edit</button>
            </div>
          ))}
        </div>
        {fund ? (
          <form onSubmit={saveFund}>
            <h3>{fund.id ? `Edit ${fund.name}` : 'New fund'}</h3>
            <label>Name</label><input value={fund.name} onChange={(e) => setFund({ ...fund, name: e.target.value })} placeholder="e.g. Harvest levy" />
            <label>Type</label>
            <select value={fund.kind} onChange={(e) => setFund({ ...fund, kind: e.target.value })}>{KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            <label>Fixed amount in &#8358; (optional)</label><input type="number" min="0" value={fund.amount} onChange={(e) => setFund({ ...fund, amount: e.target.value })} placeholder="Leave blank to let members choose" />
            <label>Short description</label><input value={fund.description || ''} onChange={(e) => setFund({ ...fund, description: e.target.value })} />
            <label>Pay into</label>
            <select value={fund.account_id || ''} onChange={(e) => setFund({ ...fund, account_id: e.target.value })}>
              <option value="">Main account</option>{accounts.map((a) => <option key={a.id} value={a.id}>{a.bank_name} {a.account_number}{a.note ? ` (${a.note})` : ''}</option>)}
            </select>
            <label>Order</label><input type="number" value={fund.sort_order} onChange={(e) => setFund({ ...fund, sort_order: Number(e.target.value) })} />
            <label className="check"><input type="checkbox" checked={fund.active} onChange={(e) => setFund({ ...fund, active: e.target.checked })} /> Show to members</label>
            <div className="row-actions"><button className="btn">Save fund</button><button type="button" className="btn ghost" onClick={() => setFund(null)}>Cancel</button></div>
          </form>
        ) : <button className="btn ghost" onClick={() => setFund(blankFund)}>+ Add a fund</button>}
      </div>

      {canKeys ? (
        <form className="card" onSubmit={saveKeys}>
          <h2>Online giving (Paystack)</h2>
          <p className="small muted">Use the <b>parish&rsquo;s own</b> Paystack account so money settles directly into the parish bank account. Get the keys from Paystack Dashboard &rarr; Settings &rarr; API Keys &amp; Webhooks.</p>
          {paystack.mode
            ? <p className="small">Status: <span className="badge">{paystack.mode} mode</span> &middot; secret key {paystack.secret_masked}</p>
            : <p className="small muted">Not connected &mdash; members can still pay by transfer.</p>}
          {paystack.broken && <p className="err">The saved secret key can no longer be read (the server secret changed). Please enter it again.</p>}
          <label>Public key</label><input value={keys.public_key} onChange={(e) => setKeys({ ...keys, public_key: e.target.value.trim() })} placeholder="pk_live_..." />
          <label>Secret key</label><input type="password" autoComplete="off" value={keys.secret_key} onChange={(e) => setKeys({ ...keys, secret_key: e.target.value.trim() })} placeholder={paystack.mode ? 'Leave blank to keep the saved key' : 'sk_live_...'} />
          <p className="small muted" style={{ marginTop: 6 }}>Stored encrypted and never shown again. In Paystack set the Webhook URL to <b style={{ wordBreak: 'break-all' }}>{origin}/api/paystack/parish/{parishId}</b></p>
          <label>Receipt number prefix</label><input value={prefix} maxLength={6} onChange={(e) => setPrefix(e.target.value.toUpperCase())} placeholder="e.g. HTA (receipts look like HTA-2026-00001)" />
          <div className="row-actions"><button className="btn">Save</button>{paystack.mode && <button type="button" className="btn danger" onClick={clearKeys}>Remove keys</button>}</div>
        </form>
      ) : <p className="small muted">Paystack keys can only be changed by the Parish Admin.</p>}
    </>
  );
}
