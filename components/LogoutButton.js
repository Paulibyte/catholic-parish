'use client';
export default function LogoutButton({ className = 'btn ghost' }) {
  return <button className={className} onClick={async () => { await fetch('/api/auth/logout', { method: 'POST' }); window.location.href = '/'; }}>Sign out</button>;
}
