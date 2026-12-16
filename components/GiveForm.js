'use client';
import { useMemo, useState } from 'react';
import { api } from './api';

const PRESETS = [1000, 2000, 5000, 10000, 20000, 50000];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmt = (n) => `₦${Number(n || 0).toLocaleString()}`;

function periodOptions(kind, now) {
  const y = Number(now.slice(0, 4));
  if (kind === 'yearly') return [y - 1, y, y + 1].map((v) => [String(v), String(v)]);
  if (kind === 'monthly') {
    const out = []; const m = Number(now.slice(5, 7));
    for (let i = -3; i <= 2; i++) { const d = new Date(Date.UTC(y, m - 1 + i, 1)); const k = d.toISOString().slice(0, 7); out.push([k, `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`]); }
    return out;
  }
  return [];
}

export default function GiveForm({ funds, paystack, generalAccount, email: initialEmail, now, initialFund }) {
  const [fundId, setFundId] = useState(initialFund || funds[0]?.id);
  const fund = funds.find((f) => f.id === fundId) || funds[0];
  const fixed = fund?.amount_kobo ? fund.amount_kobo / 100 : null;
  const [amount, setAmount] = useState(fixed || 2000);
  const periods = useMemo(() => periodOptions(fund?.kind, now), [fund?.kind, now]);
  const [period, setPeriod] = useState(fund?.kind === 'yearly' ? now.slice(0, 4) : now.slice(0, 7));
  const account = fund?.bank_name ? { name: fund.bank_name, number: fund.account_number, account: fund.account_name } : generalAccount;
  const [tab, setTab] = useState(paystack ? 'paystack' : 'transfer');
  const [email, setEmail] = useState(initialEmail);
  const [note, setNote] = useState('');
  const [proof, setProof] = useState(null);
  const [busy, setBusy] = useState(''); const [err, setErr] = useState(''); const [done, setDone] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!funds.length) return <p className="muted">Giving has not been set up for this parish yet.</p>;
  if (!paystack && !account) return <p className="muted">The parish has not added payment details yet. Please give at the parish office.</p>;

  function pickFund(f) {
    setFundId(f.id); setErr('');
    if (f.amount_kobo) setAmount(f.amount_kobo / 100);
    setPeriod(f.kind === 'yearly' ? now.slice(0, 4) : now.slice(0, 7));
  }
  const body = () => ({ fund_id: fund.id, amount, period: fund.kind === 'free' ? null : period, note, email });

  async function payOnline() {
    setErr(''); setBusy('pay');
    try { const r = await api('/api/give', { body: { ...body(), method: 'paystack' } }); window.location.href = r.url; }
    catch (e) { setErr(e.message); setBusy(''); }
  }
  async function upload(file) {
    if (!file) return;
    setErr(''); setBusy('upload');
    const form = new FormData(); form.append('file', file);
    try { setProof(await api('/api/give/proof', { form })); } catch (e) { setErr(e.message); } finally { setBusy(''); }
  }
  async function report() {
    setErr(''); setBusy('report');
    try { await api('/api/give', { body: { ...body(), method: 'transfer', proof_path: proof?.path } }); setDone(true); }
    catch (e) { setErr(e.message); } finally { setBusy(''); }
  }
  function copy() { navigator.clipboard?.writeText(account.number); setCopied(true); setTimeout(() => setCopied(false), 1500); }

  if (done) return (
    <div className="card">
      <p className="okmsg">Thank you! The parish finance team will check the account and confirm your {fund.name}. You will get a notification and a receipt once it is confirmed. God bless you.</p>
      <a className="btn ghost" href="/app/give">Back to Giving</a>
    </div>
  );

  return (
    <div className="card">
      <label style={{ marginTop: 0 }}>What are you giving for?</label>
      <div className="chips">
        {funds.map((f) => <button key={f.id} type="button" className={`chip ${f.id === fund.id ? 'on' : ''}`} onClick={() => pickFund(f)}>{f.name}</button>)}
      </div>
      {fund.description && <p className="small muted" style={{ margin: '8px 2px 0' }}>{fund.description}</p>}

      {fund.kind !== 'free' && <>
        <label>{fund.kind === 'yearly' ? 'For which year?' : 'For which month?'}</label>
        <select value={period} onChange={(e) => setPeriod(e.target.value)}>
          {periods.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </>}

      <label>Amount (&#8358;)</label>
      {fixed ? (
        <p className="small" style={{ margin: '2px 2px 6px' }}>The parish has set <b>{fmt(fixed)}</b> for {fund.name}. You may pay it in parts; each part gets a receipt.</p>
      ) : (
        <div className="amounts">
          {PRESETS.map((a) => <button key={a} type="button" className={`chip ${amount === a ? 'on' : ''}`} onClick={() => setAmount(a)}>{fmt(a)}</button>)}
        </div>
      )}
      <input type="number" min="100" inputMode="numeric" value={amount} onChange={(e) => setAmount(Number(e.target.value))} style={{ marginTop: 8 }} aria-label="Amount" />

      {paystack && account && (
        <div className="chips" style={{ margin: '16px 0 4px' }}>
          <button type="button" className={`chip ${tab === 'paystack' ? 'on' : ''}`} onClick={() => setTab('paystack')}>Card / Online</button>
          <button type="button" className={`chip ${tab === 'transfer' ? 'on' : ''}`} onClick={() => setTab('transfer')}>Bank transfer</button>
        </div>
      )}

      {tab === 'paystack' && paystack ? (
        <>
          <label>Email for your Paystack receipt</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          <label>Note (optional)</label>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Thanksgiving for my new job" />
          {err && <div className="err">{err}</div>}
          <button className="btn block" style={{ marginTop: 14 }} onClick={payOnline} disabled={!!busy}>{busy === 'pay' ? 'Opening Paystack…' : `Pay ${fmt(amount)} with Paystack`}</button>
          <p className="small muted" style={{ marginTop: 8 }}>Card, bank transfer or USSD on Paystack&rsquo;s secure page. The money goes straight to the parish account.</p>
        </>
      ) : (
        <>
          <label>Transfer {fmt(amount)} to</label>
          <div className="bank">
            <div className="muted small">{account.name}</div>
            <div className="num">{account.number} <button type="button" className="btn ghost sm" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button></div>
            <div>{account.account}</div>
          </div>
          <label>Photo of your transfer receipt</label>
          <input type="file" accept="image/*,application/pdf" onChange={(e) => upload(e.target.files?.[0])} />
          {busy === 'upload' && <p className="small muted">Uploading&hellip;</p>}
          {proof && <p className="small" style={{ color: 'var(--brand)' }}>{'✓'} Receipt attached</p>}
          <label>Sender name or transfer reference</label>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Name on the account you sent from" />
          {err && <div className="err">{err}</div>}
          <button className="btn block" style={{ marginTop: 14 }} onClick={report} disabled={!!busy}>{busy === 'report' ? 'Sending…' : 'I have made the transfer'}</button>
          <p className="small muted" style={{ marginTop: 8 }}>The finance team confirms transfers against the bank statement, then your receipt appears here.</p>
        </>
      )}
    </div>
  );
}
