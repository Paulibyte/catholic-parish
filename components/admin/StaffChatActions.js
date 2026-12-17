'use client';
import { api } from '../api';
export default function StaffChatActions({ id }) {
  return <button className="btn ghost sm" onClick={async () => { await api(`/api/chat/${id}`, { method: 'PATCH', body: { action: 'reopen' } }); location.reload(); }}>Reopen conversation</button>;
}
