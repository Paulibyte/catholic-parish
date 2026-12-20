'use client';
import { useState } from 'react';
import { api } from './api';
import PayPanel from './PayPanel';

const PRESETS = [1000, 5000, 10000, 20000, 50000, 100000];
const fmt = (n) => `\u20A6${Number(n || 0).toLocaleString()}`;

export default function ProjectSupport({ projectId, pay, email, allowPledges, myPledge }) {
  const [tab, setTab] = useState('give');
  const [amount, setAmount] = useState(5000);
  const [anon, setAnon] = useState(false);
  const [message, setMessage] = useState('');
  const [step, setStep] = useState(1);
  const [pl, setPl] = useState({ amount: myPledge?.amount || 50000, due_on: myPledge?.due || '', anonymous: false });
  const [msg, setMsg] = useState(''); const [err, setErr] = useState('');

  const pledge = async (e) => {
    e.preventDefault(); setErr('');
    try { await api('/api/projects/pledge', { body: { project_id: projectId, ...pl } }); setMsg('Thank you for your pledge! We will remind you before it is due.'); setTimeout(() => location.reload(), 1500); }
    catch (e) { setErr(e.message); }
  };
  const cancelPledge = async () => { if (!confirm('Withdraw your pledge?')) return; await api(`/api/projects/pledge?id=${myPledge.id}`, { method: 'DELETE' }); location.reload(); };

  return (
    <div className="card" id="support">
      {allowPledges && <div className="chips" style={{ marginBottom: 8 }}>
        <button type="button" className={`chip ${tab === 'give' ? 'on' : ''}`} onClick={() => setTab('give')}>Give now</button>
        <button type="button" className={`chip ${tab === 'pledge' ? 'on' : ''}`} onClick={() => setTab('pledge')}>Make a pledge</button>
      </div>}
      {msg && <div className="okmsg">{msg}</div>}
      {tab === 'give' ? (step === 1 ? <>
        <label style={{ marginTop: 0 }}>Amount (&#8358;)</label>
        <div className="amounts">{PRESETS.map((a) => <button key={a} type="button" className={`chip ${amount === a ? 'on' : ''}`} onClick={() => setAmount(a)}>{fmt(a)}</button>)}</div>
        <input type="number" min="100" value={amount} onChange={(e) => setAmount(Number(e.target.value))} style={{ marginTop: 8 }} aria-label="Amount" />
        <label>Message (optional, shown with your name)</label>
        <input value={message} maxLength={140} onChange={(e) => setMessage(e.target.value)} placeholder="e.g. In memory of my father, Late Mr Okafor" />
        <label className="check"><input type="checkbox" checked={anon} onChange={(e) => setAnon(e.target.checked)} /> Give anonymously (your name is not shown)</label>
        {err && <div className="err">{err}</div>}
        <button className="btn block" style={{ marginTop: 12 }} onClick={() => (amount >= 100 ? setStep(2) : setErr('The smallest donation is \u20A6100.'))}>Continue</button>
      </> : <>
        <button className="btn ghost sm" onClick={() => setStep(1)}>&lsaquo; Change amount</button>
        <PayPanel paystack={pay.paystack} account={pay.account} amount={amount} email={email} label="Give"
          onSubmit={(p) => api('/api/projects/donate', { body: { project_id: projectId, amount, anonymous: anon, message, ...p } })}
          onDone={() => { setStep(1); setMsg('Thank you! The parish will confirm your transfer and send your receipt.'); }} />
      </>) : (
        myPledge && !msg ? <>
          <p style={{ marginTop: 0 }}>You pledged <b>{fmt(myPledge.amount)}</b>{myPledge.due ? <> by <b>{myPledge.dueLabel}</b></> : null}. You have given <b>{fmt(myPledge.paid)}</b> so far.</p>
          <div className="track" style={{ marginBottom: 10 }}><div className="fill" style={{ width: `${Math.min(100, Math.round((myPledge.paid / myPledge.amount) * 100))}%` }} /></div>
          <div className="row-actions"><button className="btn" onClick={() => { setAmount(Math.max(100, myPledge.amount - myPledge.paid)); setTab('give'); setStep(2); }}>Pay {fmt(Math.max(0, myPledge.amount - myPledge.paid))} now</button>
            <button className="btn ghost sm" onClick={cancelPledge}>Withdraw pledge</button></div>
        </> : <form onSubmit={pledge}>
          <p className="small muted" style={{ marginTop: 0 }}>Promise an amount and pay it in parts by the date you choose. We will remind you a week before.</p>
          <label>Amount I pledge (&#8358;)</label><input type="number" min="100" value={pl.amount} onChange={(e) => setPl({ ...pl, amount: e.target.value })} />
          <label>By (optional)</label><input type="date" value={pl.due_on} onChange={(e) => setPl({ ...pl, due_on: e.target.value })} />
          <label className="check"><input type="checkbox" checked={pl.anonymous} onChange={(e) => setPl({ ...pl, anonymous: e.target.checked })} /> Keep my pledge anonymous</label>
          {err && <div className="err">{err}</div>}
          <button className="btn block" style={{ marginTop: 12 }}>Make my pledge</button>
        </form>
      )}
    </div>
  );
}
