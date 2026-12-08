'use client';
import { useState } from 'react';
import { api } from './api';

const PRESETS = [500, 1000, 2000, 5000, 10000, 20000];

export default function SupportForm({ paystack, bank, email: initialEmail }) {
  const [tab, setTab] = useState(paystack ? 'paystack' : 'transfer');
  const [amount, setAmount] = useState(2000);
  const [email, setEmail] = useState(initialEmail);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [done, setDone] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!paystack && !bank) return <p className="muted">Giving details will be available soon.</p>;

  async function payOnline() {
    setErr(''); setBusy(true);
    try { const r = await api('/api/donate', { body: { method: 'paystack', amount, email, note } }); window.location.href = r.url; }
    catch (e) { setErr(e.message); setBusy(false); }
  }
  async function reportTransfer() {
    setErr(''); setBusy(true);
    try { await api('/api/donate', { body: { method: 'transfer', amount, note } }); setDone(true); }
    catch (e) { setErr(e.message); } finally { setBusy(false); }
  }
  function copy() { navigator.clipboard?.writeText(bank.number); setCopied(true); setTimeout(() => setCopied(false), 1500); }

  return (
    <div className="card">
      {paystack && bank && (
        <div className="chips" style={{ marginBottom: 12 }}>
          <button className={`chip ${tab === 'paystack' ? 'on' : ''}`} onClick={() => setTab('paystack')}>Card / Online</button>
          <button className={`chip ${tab === 'transfer' ? 'on' : ''}`} onClick={() => setTab('transfer')}>Bank transfer</button>
        </div>
      )}
      <label>Amount (&#8358;)</label>
      <div className="amounts">
        {PRESETS.map((a) => <button key={a} className={`chip ${amount === a ? 'on' : ''}`} onClick={() => setAmount(a)}>&#8358;{a.toLocaleString()}</button>)}
      </div>
      <input type="number" min="100" inputMode="numeric" value={amount} onChange={(e) => setAmount(Number(e.target.value))} style={{ marginTop: 8 }} aria-label="Other amount" />

      {tab === 'paystack' ? (
        <>
          <label>Email for your receipt</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          <label>Message (optional)</label>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. In thanksgiving" />
          {err && <div className="err">{err}</div>}
          <button className="btn block" style={{ marginTop: 14 }} onClick={payOnline} disabled={busy}>{busy ? 'Opening Paystack…' : `Give ₦${(amount || 0).toLocaleString()} with Paystack`}</button>
          <p className="small muted" style={{ marginTop: 8 }}>Card, bank transfer or USSD through Paystack&rsquo;s secure page.</p>
        </>
      ) : done ? (
        <p className="okmsg">Thank you! Your gift is recorded and will show as received once confirmed. God bless you.</p>
      ) : (
        <>
          <label>Transfer to</label>
          <div className="bank">
            <div className="muted small">{bank.name}</div>
            <div className="num">{bank.number} <button className="btn ghost sm" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button></div>
            <div>{bank.account}</div>
          </div>
          <label>Message (optional)</label>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. sender name on the transfer" />
          {err && <div className="err">{err}</div>}
          <button className="btn block" style={{ marginTop: 14 }} onClick={reportTransfer} disabled={busy}>I have made the transfer</button>
        </>
      )}
    </div>
  );
}
