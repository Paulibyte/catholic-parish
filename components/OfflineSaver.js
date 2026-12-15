'use client';
import { useEffect, useState } from 'react';

export default function OfflineSaver() {
  const [supported, setSupported] = useState(false);
  const [state, setState] = useState({ phase: 'idle' });
  useEffect(() => { setSupported('serviceWorker' in navigator && 'caches' in window); }, []);
  if (!supported) return null;

  async function save() {
    setState({ phase: 'working', done: 0, total: 0 });
    try {
      const { urls } = await fetch('/api/offline', { cache: 'no-store' }).then((r) => r.json());
      const reg = await navigator.serviceWorker.ready;
      const ch = new MessageChannel();
      ch.port1.onmessage = (e) => {
        if (e.data.type === 'progress') setState({ phase: 'working', done: e.data.done, total: e.data.total });
        if (e.data.type === 'finished') setState({ phase: 'done', failed: e.data.failed, total: e.data.done });
      };
      reg.active.postMessage({ type: 'precache', urls }, [ch.port2]);
    } catch { setState({ phase: 'error' }); }
  }

  return (
    <div className="card">
      <h3>Pray without data</h3>
      <p className="small muted">Save all prayers and the Rosary on this phone so they open even with no network. With the phone&rsquo;s own voice, listening also works offline; natural voices work offline for lines you have already heard.</p>
      {state.phase === 'working' && <p className="small">Saving&hellip; {state.done} of {state.total || '…'}</p>}
      {state.phase === 'done' && <p className="okmsg">&#10003; Saved {state.total - state.failed} pages for offline use.</p>}
      {state.phase === 'error' && <p className="err">Could not save right now. Check your connection and try again.</p>}
      <button className="btn ghost sm" onClick={save} disabled={state.phase === 'working'}>{state.phase === 'done' ? 'Update saved prayers' : 'Save prayers for offline'}</button>
    </div>
  );
}
