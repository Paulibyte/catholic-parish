'use client';
import { useState } from 'react';

export default function AppUpload({ app }) {
  const [version, setVersion] = useState(app.version || '');
  const [notes, setNotes] = useState(app.notes || '');
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [pct, setPct] = useState(0);

  function submit(e, extra = {}) {
    e?.preventDefault(); setErr(''); setBusy(true);
    const form = new FormData();
    form.append('version', version); form.append('notes', notes);
    if (file) form.append('file', file);
    for (const [k, v] of Object.entries(extra)) form.append(k, v);
    // XMLHttpRequest so we can show upload progress for a large APK.
    const x = new XMLHttpRequest();
    x.open('POST', '/api/super/app');
    x.upload.onprogress = (ev) => ev.lengthComputable && setPct(Math.round((ev.loaded / ev.total) * 100));
    x.onload = () => { if (x.status < 300) location.reload(); else { setErr(JSON.parse(x.responseText || '{}').error || 'Upload failed'); setBusy(false); } };
    x.onerror = () => { setErr('Upload failed. Check your connection.'); setBusy(false); };
    x.send(form);
  }

  return (
    <>
      <h1>Android app</h1>
      <div className="card">
        {app.url ? (
          <p>Current app: <b>v{app.version || '?'}</b> &middot; {(app.apk_size / 1048576).toFixed(1)} MB &middot; <a href={app.url}>download</a><br />
            <span className="small muted">Members download it from <b>/download</b> (linked from their Me page).</span></p>
        ) : <p className="muted">No app uploaded yet. Build it with GitHub Actions (see <b>mobile/README-ANDROID.md</b>), then upload the APK here.</p>}
      </div>
      <form className="card" onSubmit={submit}>
        <h2>Upload a new version</h2>
        <label>APK file</label>
        <input type="file" accept=".apk" onChange={(e) => setFile(e.target.files[0] || null)} />
        <label>Version</label>
        <input value={version} onChange={(e) => setVersion(e.target.value)} placeholder="e.g. 1.0.0" />
        <label>What&rsquo;s new (shown on the download page)</label>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
        {busy && file && <p className="small">Uploading&hellip; {pct}%</p>}
        {err && <div className="err">{err}</div>}
        <div className="row-actions">
          <button className="btn" disabled={busy}>{file ? 'Upload app' : 'Save details'}</button>
          {app.url && <button type="button" className="btn danger" disabled={busy} onClick={() => confirm('Remove the app download?') && submit(null, { remove: '1' })}>Remove download</button>}
        </div>
      </form>
    </>
  );
}
