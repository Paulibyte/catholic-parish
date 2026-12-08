'use client';
import { api } from './api';
export default function SwitchParish({ parishes, current }) {
  return (
    <div className="card">
      <h3>My parishes</h3>
      <select value={current} onChange={async (e) => { await api('/api/auth/switch', { body: { parishId: Number(e.target.value) } }); window.location.href = '/app'; }}>
        {parishes.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
    </div>
  );
}
