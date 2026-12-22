'use client';
import { useState } from 'react';
export default function RunBackupButton() {
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState('');
  async function go() {
    setBusy(true); setMsg('');
    const r = await fetch('/api/super/backup', { method: 'POST' }).then((x) => x.json()).catch(() => ({ ok: false, error: 'Network error' }));
    setMsg(r.ok ? `Done in ${r.seconds}s.` : `Failed: ${r.error}`); setBusy(false);
    if (r.ok) setTimeout(() => location.reload(), 800);
  }
  return <div><button className="btn sm" disabled={busy} onClick={go}>{busy ? 'Backing up\u2026' : 'Back up now (database + files)'}</button> {msg && <span className="small">{msg}</span>}</div>;
}
