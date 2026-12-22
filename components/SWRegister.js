'use client';
import { useEffect } from 'react';

export default function SWRegister() {
  useEffect(() => {
    // Chrome/Edge/Samsung fire this once, early: keep it so an "Install app" button can use it later.
    const keep = (e) => { e.preventDefault(); window.__pcInstall = e; window.dispatchEvent(new Event('pc-install-ready')); };
    const done = () => { window.__pcInstall = null; try { localStorage.setItem('pc-installed', '1'); } catch {} window.dispatchEvent(new Event('pc-install-ready')); };
    window.addEventListener('beforeinstallprompt', keep);
    window.addEventListener('appinstalled', done);
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol !== 'https:' && location.hostname !== 'localhost') return;
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, []);
  return null;
}
