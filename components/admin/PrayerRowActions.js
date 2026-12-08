'use client';
import Link from 'next/link';
import { api } from '../api';

export default function PrayerRowActions({ k, custom, shared, hidden }) {
  async function restore() {
    if (!confirm(shared ? 'Restore the shared version of this prayer?' : 'Delete this parish prayer?')) return;
    await api(`/api/admin/prayers?key=${encodeURIComponent(k)}`, { method: 'DELETE' }); location.reload();
  }
  return (
    <div style={{ display: 'flex', gap: 6 }}>
      <Link className="btn ghost sm" href={`/admin/prayers/edit?key=${encodeURIComponent(k)}`}>{hidden ? 'Edit / show' : 'Edit'}</Link>
      {custom && <button className="btn danger sm" onClick={restore}>{shared ? 'Restore' : 'Delete'}</button>}
    </div>
  );
}
