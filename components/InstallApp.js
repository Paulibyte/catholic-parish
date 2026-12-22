'use client';
import { useEffect, useState } from 'react';

// Works out how this phone/computer can install the app and shows the right button or steps.
function detect() {
  const ua = navigator.userAgent || '';
  const native = /ParishConnectApp/.test(ua) || Boolean(window.Capacitor?.isNativePlatform?.());
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const iosSafari = ios && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(ua);
  const android = /Android/.test(ua);
  const samsung = /SamsungBrowser/.test(ua);
  const inApp = /FBAN|FBAV|Instagram|WhatsApp|Line\//.test(ua);
  return { native, standalone, ios, iosSafari, android, samsung, inApp, prompt: window.__pcInstall || null };
}

const ShareIcon = () => <svg width="16" height="18" viewBox="0 0 16 18" style={{ verticalAlign: '-3px' }} aria-label="Share"><path d="M8 1v10M4.5 4.5 8 1l3.5 3.5M3 7H1.5v10h13V7H13" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;

export default function InstallApp({ variant = 'card', apk = false }) {
  const [env, setEnv] = useState(null);
  const [hidden, setHidden] = useState(false);
  const [steps, setSteps] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const update = () => setEnv(detect());
    update();
    window.addEventListener('pc-install-ready', update);
    try { if (variant === 'banner' && Number(localStorage.getItem('pc-install-dismissed') || 0) > Date.now()) setHidden(true); } catch {}
    return () => window.removeEventListener('pc-install-ready', update);
  }, [variant]);

  if (!env || env.native || hidden) return null;
  if (env.standalone) return variant === 'banner' ? null : <div className="card install"><b>{'\u2713'} The app is installed on this device.</b><p className="small muted" style={{ margin: '4px 0 0' }}>Open it from your home screen. Turn on notifications under Me to get prayer reminders and parish news.</p></div>;

  async function install() {
    const p = window.__pcInstall;
    if (!p) { setSteps(true); return; }
    p.prompt();
    const r = await p.userChoice.catch(() => null);
    window.__pcInstall = null;
    if (r?.outcome === 'accepted') setDone(true); else setEnv(detect());
  }
  function dismiss() {
    try { localStorage.setItem('pc-install-dismissed', String(Date.now() + 30 * 864e5)); } catch {}
    setHidden(true);
  }

  const how = env.iosSafari ? (
    <ol className="small" style={{ margin: '6px 0 0', paddingLeft: 20 }}>
      <li>Tap the <b>Share</b> button <ShareIcon /> at the bottom of Safari (top on iPad).</li>
      <li>Scroll down and tap <b>Add to Home Screen</b>.</li>
      <li>Tap <b>Add</b>. Open <b>Parish</b> from your home screen, then turn on notifications under <b>Me</b>.</li>
    </ol>
  ) : env.ios ? (
    <p className="small" style={{ margin: '6px 0 0' }}>On iPhone the app is installed from <b>Safari</b>. Copy this page&rsquo;s address, open it in Safari, then tap Share <ShareIcon /> &rarr; <b>Add to Home Screen</b>.</p>
  ) : env.inApp ? (
    <p className="small" style={{ margin: '6px 0 0' }}>You opened this inside another app (e.g. WhatsApp). Tap the <b>&#8942;</b> menu and choose <b>Open in browser</b> (Chrome), then install from there.</p>
  ) : (
    <ol className="small" style={{ margin: '6px 0 0', paddingLeft: 20 }}>
      <li>Open your browser menu: <b>&#8942;</b> at the top right in Chrome{env.samsung ? <>, or <b>&#9776;</b> at the bottom in Samsung Internet</> : ''}.</li>
      <li>Tap <b>Install app</b> or <b>Add to Home screen</b>.</li>
      <li>Tap <b>Install</b> / <b>Add</b>. Open <b>Parish</b> from your home screen.</li>
    </ol>
  );

  if (done) return <div className={`card install ${variant}`}><b>{'\u2713'} Installed!</b> <span className="small">Find <b>Parish</b> on your home screen.</span></div>;

  return (
    <div className={`card install ${variant}`}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <img src="/images/icon-192.png" alt="" width="44" height="44" style={{ borderRadius: 11, flex: 'none' }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <b>Install Parish Connect</b>
          <div className="small muted">Opens from your home screen like an app, works with poor network, and sends prayer reminders.</div>
        </div>
        {variant === 'banner' && <button className="icon-btn" aria-label="Not now" onClick={dismiss} style={{ fontSize: '1rem' }}>{'\u2715'}</button>}
      </div>
      {env.prompt ? <button className="btn block" style={{ marginTop: 10 }} onClick={install}>Install app</button>
        : steps || variant !== 'banner' ? how
        : <button className="btn block" style={{ marginTop: 10 }} onClick={() => setSteps(true)}>Show me how</button>}
      {apk && env.android && <p className="small muted" style={{ margin: '8px 0 0' }}>Prefer prayer <b>alarms</b> that ring with the parish hymn? <a href="/download">Get the Android app</a> instead.</p>}
    </div>
  );
}
