'use client';
import { useEffect } from 'react';
// Sends uncaught errors to /api/log (once per message per page load).
export default function ErrorReporter() {
  useEffect(() => {
    const seen = new Set();
    const send = (message, stack) => {
      if (!message || seen.has(message) || seen.size > 10) return;
      seen.add(message);
      try { navigator.sendBeacon?.('/api/log', new Blob([JSON.stringify({ message, stack, url: location.pathname })], { type: 'application/json' })); } catch {}
    };
    const onErr = (e) => send(String(e.message || e.error?.message || 'error'), e.error?.stack);
    const onRej = (e) => send(String(e.reason?.message || e.reason || 'unhandled rejection'), e.reason?.stack);
    window.addEventListener('error', onErr); window.addEventListener('unhandledrejection', onRej);
    return () => { window.removeEventListener('error', onErr); window.removeEventListener('unhandledrejection', onRej); };
  }, []);
  return null;
}
