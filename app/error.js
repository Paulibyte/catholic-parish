'use client';
import { useEffect } from 'react';
// Friendly page when something breaks, and the error is reported to the platform owner.
export default function Error({ error, reset }) {
  useEffect(() => {
    try { navigator.sendBeacon?.('/api/log', new Blob([JSON.stringify({ message: error?.message || 'page error', stack: `${error?.digest || ''}\n${error?.stack || ''}`, url: location.pathname })], { type: 'application/json' })); } catch {}
  }, [error]);
  return (
    <main className="center-screen"><div className="auth card" style={{ textAlign: 'center' }}>
      <div className="crest-lg">{'\u271D'}</div>
      <h2>Something went wrong</h2>
      <p className="muted">Sorry about that. It has been reported. Please try again.</p>
      <div className="row-actions" style={{ justifyContent: 'center' }}><button className="btn" onClick={() => reset()}>Try again</button><a className="btn ghost" href="/app">Home</a></div>
    </div></main>
  );
}
