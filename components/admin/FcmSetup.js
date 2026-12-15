'use client';
import { useState } from 'react';
import { api } from '../api';

export default function FcmSetup({ fcm, counts }) {
  const [json, setJson] = useState('');
  const [msg, setMsg] = useState(''); const [err, setErr] = useState('');
  async function save() {
    setErr(''); setMsg('');
    try { const r = await api('/api/super/fcm', { body: { json } }); setMsg(`Saved for Firebase project ${r.project_id}.`); setTimeout(() => location.reload(), 1200); } catch (e) { setErr(e.message); }
  }
  async function test() {
    setErr(''); setMsg('');
    try { const r = await api('/api/super/fcm', { body: { action: 'test' } }); setMsg(`Test sent to ${r.sent} of your device(s)${r.failed ? `, ${r.failed} failed` : ''}${r.removed ? `, ${r.removed} old device(s) removed` : ''}.`); } catch (e) { setErr(e.message); }
  }
  async function remove() { if (confirm('Remove the Firebase key?')) { await api('/api/super/fcm', { body: { action: 'remove' } }); location.reload(); } }
  return (
    <>
      <h1>Notifications</h1>
      <div className="grid2" style={{ marginBottom: 14 }}>
        <div className="tile"><div className="muted small">Browsers signed up</div><div className="n" style={{ fontSize: '1.4rem' }}>{counts.web}</div></div>
        <div className="tile"><div className="muted small">Android app phones</div><div className="n" style={{ fontSize: '1.4rem' }}>{counts.app}</div></div>
      </div>
      <div className="card">
        <h2>Browser notifications</h2>
        <p className="small">Ready. They work on Android phones that use the website in Chrome, and on computers, with no setup. Members turn them on from the bell page.</p>
      </div>
      <div className="card">
        <h2>Android app notifications (Firebase)</h2>
        {fcm ? <p className="small" style={{ color: 'var(--ok)' }}>&#10003; Connected to Firebase project <b>{fcm.project_id}</b>.</p>
          : <p className="small">Not set up. Until it is, app users see parish news in the in-app bell, but their phone won&rsquo;t ring for it while the app is closed.</p>}
        <ol className="small" style={{ paddingLeft: 18 }}>
          <li>At <b>console.firebase.google.com</b>, create a free project (e.g. &ldquo;Parish Connect&rdquo;).</li>
          <li>Add an <b>Android app</b> with package name <b>com.jobtins.parishconnect</b>. Download <b>google-services.json</b> and add it to GitHub as the secret <b>GOOGLE_SERVICES_JSON</b> (paste the file&rsquo;s contents), then rebuild the app.</li>
          <li>In Firebase: <b>Project settings &rarr; Service accounts &rarr; Generate new private key</b>. Open the downloaded file and paste its contents below.</li>
        </ol>
        <textarea value={json} onChange={(e) => setJson(e.target.value)} placeholder='{"type": "service_account", "project_id": ...}' style={{ fontFamily: 'monospace', fontSize: '.8rem', minHeight: 120 }} />
        <div className="row-actions">
          <button className="btn" onClick={save} disabled={!json.trim()}>{fcm ? 'Replace key' : 'Save key'}</button>
          {fcm && <button className="btn danger" onClick={remove}>Remove</button>}
        </div>
        <p className="small muted" style={{ marginTop: 8 }}>The private key is stored encrypted and is never shown again.</p>
      </div>
      <div className="card">
        <h3>Send a test</h3>
        <p className="small">Sends a test notification to your own phones and browsers (open a parish first via Parishes &rarr; Manage, and turn notifications on there).</p>
        <button className="btn ghost" onClick={test}>Send test to me</button>
      </div>
      {msg && <div className="okmsg">{msg}</div>}{err && <div className="err">{err}</div>}
    </>
  );
}
