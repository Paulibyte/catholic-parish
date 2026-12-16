'use client';
import { useState } from 'react';
import { api } from '../api';

export default function AdminIntentions({ date, groups: g0, types, times }) {
  const [groups, setGroups] = useState(g0);
  const [err, setErr] = useState('');
  const [form, setForm] = useState(null);
  const set = (id, patch) => setGroups(groups.map((g) => ({ ...g, items: g.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) })));

  async function act(i, action) {
    if (action === 'cancel' && !confirm('Cancel this intention?')) return;
    if (action === 'paid' && !confirm(`Record ${i.amount} received in cash for this intention?`)) return;
    setErr('');
    try {
      const r = await api('/api/admin/bookings/intentions', { method: 'PATCH', body: { id: i.id, action } });
      const labels = { booked: 'Booked', read: 'Offered', cancelled: 'Cancelled' };
      set(i.id, { status: r.status, statusLabel: labels[r.status] || r.status });
    } catch (e) { setErr(e.message); }
  }
  async function add(e) {
    e.preventDefault(); setErr('');
    try { await api('/api/admin/bookings/intentions', { body: { ...form, date } }); location.reload(); } catch (e) { setErr(e.message); }
  }

  return (
    <>
      {err && <div className="err no-print">{err}</div>}
      {groups.map((g) => {
        const live = g.items.filter((i) => ['booked', 'read'].includes(i.status));
        const other = g.items.filter((i) => !['booked', 'read'].includes(i.status));
        return (
          <div key={g.time}>
            <h3>{g.title} <span className="small muted">({live.length})</span></h3>
            {live.length === 0 && <p className="small muted">No intentions.</p>}
            {[...new Set(live.map((i) => i.type))].map((type) => (
              <div key={type} style={{ marginBottom: 8 }}>
                <b className="small">{type}</b>
                <ol>{live.filter((i) => i.type === type).map((i) => (
                  <li key={i.id} style={i.status === 'read' ? { color: 'var(--muted)' } : null}>
                    {i.intention} <span className="small muted">&mdash; {i.by}</span>
                    <span className="no-print small">
                      {' '}<span className="muted">({i.amount}{i.office ? ', office' : ''})</span>
                      {i.status === 'booked' ? <button className="btn ghost sm" style={{ marginLeft: 6, padding: '2px 8px' }} onClick={() => act(i, 'read')}>Offered</button>
                        : <button className="btn ghost sm" style={{ marginLeft: 6, padding: '2px 8px' }} onClick={() => act(i, 'unread')}>{'✓'} Offered</button>}
                      <button className="btn ghost sm" style={{ marginLeft: 4, padding: '2px 8px' }} onClick={() => act(i, 'cancel')}>Cancel</button>
                    </span>
                  </li>
                ))}</ol>
              </div>
            ))}
            {other.length > 0 && <div className="no-print small" style={{ background: '#fff8ee', borderRadius: 10, padding: '6px 10px', margin: '6px 0' }}>
              <b>Not yet paid / awaiting confirmation</b>
              {other.map((i) => (
                <div key={i.id} style={{ margin: '4px 0' }}>{i.type}: {i.intention} &mdash; {i.by} ({i.amount}) <span className="badge gray">{i.statusLabel}</span>
                  {i.status === 'unpaid' && <button className="btn ghost sm" style={{ marginLeft: 6, padding: '2px 8px' }} onClick={() => act(i, 'paid')}>Paid in cash</button>}
                  {i.status === 'awaiting' && <a className="small" style={{ marginLeft: 6 }} href="/admin/giving">Confirm in Giving</a>}
                </div>
              ))}
            </div>}
          </div>
        );
      })}

      <div className="no-print" style={{ marginTop: 18 }}>
        {form ? (
          <form className="card" onSubmit={add}>
            <h3 style={{ marginTop: 0 }}>Add an intention booked at the office</h3>
            <div className="grid2">
              <div><label>Mass</label><select value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })}>{times.map((t) => <option key={t.time} value={t.time}>{t.title}</option>)}</select></div>
              <div><label>Kind</label><select value={form.type_id} onChange={(e) => { const t = types.find((x) => x.id === Number(e.target.value)); setForm({ ...form, type_id: t.id, amount: t.stipend }); }}>{types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
            </div>
            <label>Intention</label><input value={form.intention} onChange={(e) => setForm({ ...form, intention: e.target.value })} placeholder="For the repose of the soul of ..." />
            <div className="grid2">
              <div><label>Requested by</label><input value={form.requested_by} onChange={(e) => setForm({ ...form, requested_by: e.target.value })} /></div>
              <div><label>Phone</label><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            </div>
            <div className="grid2">
              <div><label>Stipend received (&#8358;)</label><input type="number" min="0" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></div>
              <div><label>Paid by</label><select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}><option value="cash">Cash</option><option value="pos">POS</option><option value="transfer">Transfer</option></select></div>
            </div>
            <div className="row-actions"><button className="btn">Add &amp; issue receipt</button><button type="button" className="btn ghost" onClick={() => setForm(null)}>Close</button></div>
          </form>
        ) : times.length > 0 && types.length > 0 && <button className="btn ghost" onClick={() => setForm({ time: times[0].time, type_id: types[0].id, amount: types[0].stipend, intention: '', requested_by: '', phone: '', method: 'cash' })}>+ Add an office booking</button>}
      </div>
    </>
  );
}
