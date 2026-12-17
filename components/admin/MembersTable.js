'use client';
import { useState } from 'react';
import { api } from '../api';

const ROLES = [['member', 'Parishioner'], ['catechist', 'Catechist'], ['shop', 'Shop / Repository'], ['finance', 'Finance / Treasurer'], ['priest', 'Priest'], ['admin', 'Parish Admin']];

export default function MembersTable({ rows: initial, me }) {
  const [rows, setRows] = useState(initial);
  const [err, setErr] = useState('');
  async function update(userId, patch) {
    setErr('');
    try { await api('/api/admin/members', { method: 'PATCH', body: { userId, ...patch } }); setRows(rows.map((r) => (r.id === userId ? { ...r, ...patch } : r))); }
    catch (e) { setErr(e.message); }
  }
  return (
    <div className="card" style={{ padding: 8, overflowX: 'auto' }}>
      {err && <div className="err">{err}</div>}
      <table className="tbl">
        <thead><tr><th>Name</th><th>Role</th><th>Status</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td><b>{r.name}</b><div className="muted small">{[r.phone, r.email].filter(Boolean).join(' · ')}</div></td>
              <td><select value={r.role} disabled={r.id === me} onChange={(e) => update(r.id, { role: e.target.value })}>{ROLES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></td>
              <td>
                {r.status === 'pending'
                  ? <button className="btn sm" onClick={() => update(r.id, { status: 'active' })}>Approve</button>
                  : <select value={r.status} disabled={r.id === me} onChange={(e) => update(r.id, { status: e.target.value })}>
                      <option value="active">Active</option><option value="blocked">Blocked</option>
                    </select>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p className="muted" style={{ padding: 8 }}>No members found.</p>}
    </div>
  );
}
