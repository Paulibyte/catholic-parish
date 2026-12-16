'use client';
import { useState } from 'react';
import { api } from '../api';

export default function AdminPrayers({ rows: r0 }) {
  const [rows, setRows] = useState(r0);
  const act = async (id, action) => { await api('/api/admin/bookings/prayers', { method: 'PATCH', body: { id, action } }); setRows(rows.filter((r) => r.id !== id)); };
  if (!rows.length) return <p className="muted">No requests here.</p>;
  return (
    <ol>
      {rows.map((r) => (
        <li key={r.id} style={{ marginBottom: 12 }}>
          <div style={{ whiteSpace: 'pre-wrap' }}>{r.request}</div>
          <div className="small muted">{r.name || 'Name withheld'}<span className="no-print">{r.name ? '' : ` (${r.realName})`} &middot; {r.at}</span></div>
          <div className="no-print" style={{ marginTop: 4 }}>
            {r.status === 'new'
              ? <button className="btn sm" onClick={() => act(r.id, 'prayed')}>{'\u{1F64F}'} Prayed for</button>
              : <button className="btn ghost sm" onClick={() => act(r.id, 'new')}>Move back to new</button>}
            <button className="btn ghost sm" style={{ marginLeft: 6 }} onClick={() => act(r.id, 'archive')}>Archive</button>
          </div>
        </li>
      ))}
    </ol>
  );
}
