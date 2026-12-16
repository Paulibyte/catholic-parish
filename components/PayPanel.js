'use client';
import { useState } from 'react';
import { api } from './api';

const fmt = (n) => `₦${Number(n || 0).toLocaleString()}`;

/** Card / transfer payment block used by bookings. onSubmit({ method, email, proof_path, note, amount }) must return the API result. */
export default function PayPanel({ paystack, account, amount: initial, min = 0, max = null, editable = false, email: initialEmail = '', label = 'Pay', onSubmit, onDone }) {
  const [tab, setTab] = useState(paystack ? 'paystack' : 'transfer');
  const [amount, setAmount] = useState(initial);
  const [email, setEmail] = useState(initialEmail);
  const [note, setNote] = useState('');
  const [proof, setProof] = useState(null);
  const [busy, setBusy] = useState(''); const [err, setErr] = useState('');
  const [copied, setCopied] = useState(false);

  if (!paystack && !account) return <p className="small muted">The parish has not added payment details yet. Please pay at the parish office.</p>;

  async function upload(file) {
    if (!file) return;
    setErr(''); setBusy('upload');
    const form = new FormData(); form.append('file', file);
    try { setProof(await api('/api/give/proof', { form })); } catch (e) { setErr(e.message); } finally { setBusy(''); }
  }
  async function go(method) {
    setErr(''); setBusy(method);
    try {
      if (editable && (amount < min || (max && amount > max))) throw new Error(`Enter an amount between ${fmt(min)} and ${fmt(max)}.`);
      const r = await onSubmit({ method, email, note, proof_path: proof?.path, amount });
      if (r?.url) { window.location.href = r.url; return; }
      onDone?.(r);
    } catch (e) { setErr(e.message); }
    setBusy('');
  }
  function copy() { navigator.clipboard?.writeText(account.number); setCopied(true); setTimeout(() => setCopied(false), 1500); }

  return (
    <div>
      {editable ? <>
        <label>Amount (&#8358;)</label>
        <input type="number" min={min} max={max || undefined} inputMode="numeric" value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
        {max ? <p className="small muted" style={{ margin: '4px 2px' }}>Between {fmt(min)} and {fmt(max)}</p> : null}
      </> : <p style={{ margin: '10px 2px' }}>Amount: <b>{fmt(amount)}</b></p>}
      {paystack && account && (
        <div className="chips" style={{ margin: '10px 0 4px' }}>
          <button type="button" className={`chip ${tab === 'paystack' ? 'on' : ''}`} onClick={() => setTab('paystack')}>Card / Online</button>
          <button type="button" className={`chip ${tab === 'transfer' ? 'on' : ''}`} onClick={() => setTab('transfer')}>Bank transfer</button>
        </div>
      )}
      {tab === 'paystack' && paystack ? <>
        <label>Email for your Paystack receipt</label>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        {err && <div className="err">{err}</div>}
        <button type="button" className="btn block" style={{ marginTop: 14 }} disabled={!!busy} onClick={() => go('paystack')}>{busy === 'paystack' ? 'Opening Paystack…' : `${label} ${fmt(amount)} with Paystack`}</button>
      </> : <>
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
        <button type="button" className="btn block" style={{ marginTop: 14 }} disabled={!!busy} onClick={() => go('transfer')}>{busy === 'transfer' ? 'Sending…' : 'I have made the transfer'}</button>
      </>}
    </div>
  );
}
