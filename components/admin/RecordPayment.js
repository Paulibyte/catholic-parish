'use client';
import { useEffect, useState } from 'react';
import { api } from '../api';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function RecordPayment({ funds, month, today }) {
  const year = Number(month.slice(0, 4));
  const [fundId, setFundId] = useState(funds[0]?.id);
  const fund = funds.find((f) => f.id === Number(fundId)) || funds[0];
  const [f, setF] = useState({ amount: funds[0]?.amount || '', method: 'cash', paid_on: today, note: '', donor_name: '', donor_phone: '' });
  const [period, setPeriod] = useState(fund?.kind === 'yearly' ? String(year) : month);
  const [term, setTerm] = useState(''); const [hits, setHits] = useState([]); const [member, setMember] = useState(null);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [done, setDone] = useState(null);

  useEffect(() => {
    if (member || term.trim().length < 2) { setHits([]); return; }
    const t = setTimeout(() => fetch(`/api/admin/giving/members?q=${encodeURIComponent(term)}`).then((r) => r.json()).then((r) => setHits(Array.isArray(r) ? r : [])), 250);
    return () => clearTimeout(t);
  }, [term, member]);

  function pickFund(id) {
    const nf = funds.find((x) => x.id === Number(id));
    setFundId(Number(id)); setF({ ...f, amount: nf.amount || f.amount });
    setPeriod(nf.kind === 'yearly' ? String(year) : month);
  }
  async function save(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const r = await api('/api/admin/giving/gifts', { body: { ...f, fund_id: fund.id, period: fund.kind === 'free' ? null : period, user_id: member?.id || null } });
      setDone({ ...r, who: member?.name || f.donor_name, amount: f.amount, fund: fund.name });
      setMember(null); setTerm(''); setF({ ...f, note: '', donor_name: '', donor_phone: '', amount: fund.amount || '' });
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }

  const monthOpts = []; for (let m = 1; m <= 12; m++) for (const y of [year - 1, year]) monthOpts.push([`${y}-${String(m).padStart(2, '0')}`, `${MONTHS[m - 1]} ${y}`]);
  monthOpts.sort((a, b) => b[0].localeCompare(a[0]));

  return (
    <form className="card" onSubmit={save}>
      {done && <div className="okmsg">Recorded &#8358;{Number(done.amount).toLocaleString()} {done.fund} for {done.who}. Receipt <b>{done.receipt_no}</b> &middot; <a href={`/app/give/receipt/${done.id}`}>print receipt</a></div>}
      <label style={{ marginTop: 0 }}>Member</label>
      {member ? (
        <div className="bank" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ flex: 1 }}><b>{member.name}</b><div className="small muted">{member.phone}</div></div>
          <button type="button" className="btn ghost sm" onClick={() => setMember(null)}>Change</button>
        </div>
      ) : <>
        <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search by name or phone" />
        {hits.length > 0 && <div className="list" style={{ marginTop: 6 }}>{hits.map((h) => <div key={h.id} className="row" style={{ cursor: 'pointer' }} onClick={() => setMember(h)}><div className="grow"><b>{h.name}</b><div className="small muted">{h.phone}</div></div></div>)}</div>}
        <p className="small muted" style={{ margin: '6px 2px' }}>Not on the app? Type their name instead:</p>
        <div className="grid2"><input value={f.donor_name} onChange={(e) => setF({ ...f, donor_name: e.target.value })} placeholder="Full name" /><input value={f.donor_phone} onChange={(e) => setF({ ...f, donor_phone: e.target.value })} placeholder="Phone (optional)" /></div>
      </>}

      <label>Fund</label>
      <select value={fund?.id} onChange={(e) => pickFund(e.target.value)}>{funds.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
      {fund?.kind === 'yearly' && <><label>For year</label><select value={period} onChange={(e) => setPeriod(e.target.value)}>{[year - 2, year - 1, year, year + 1].map((y) => <option key={y} value={y}>{y}</option>)}</select></>}
      {fund?.kind === 'monthly' && <><label>For month</label><select value={period} onChange={(e) => setPeriod(e.target.value)}>{monthOpts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></>}

      <div className="grid2">
        <div><label>Amount (&#8358;)</label><input type="number" min="100" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></div>
        <div><label>Paid by</label><select value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })}><option value="cash">Cash</option><option value="pos">POS</option><option value="cheque">Cheque</option><option value="transfer">Bank transfer</option></select></div>
      </div>
      <label>Date paid</label><input type="date" value={f.paid_on} max={today} onChange={(e) => setF({ ...f, paid_on: e.target.value })} />
      <label>Note (optional)</label><input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="e.g. cheque number" />
      {err && <div className="err">{err}</div>}
      <button className="btn block" style={{ marginTop: 14 }} disabled={busy}>{busy ? 'Saving\u2026' : 'Record payment & issue receipt'}</button>
    </form>
  );
}
