'use client';
import { useEffect, useRef, useState } from 'react';
import { api } from './api';

const time = (iso) => new Date(iso).toLocaleString('en-NG', { hour: 'numeric', minute: '2-digit', day: 'numeric', month: 'short', timeZone: 'Africa/Lagos' });
const MIME_EXT = [['audio/webm', '.webm'], ['audio/ogg', '.ogg'], ['audio/mp4', '.m4a']];

export default function ChatThread({ id, initial, status: s0, staff = false, otherName }) {
  const [msgs, setMsgs] = useState(initial);
  const [status, setStatus] = useState(s0);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(''); const [err, setErr] = useState('');
  const [rec, setRec] = useState(null); const [secs, setSecs] = useState(0);
  const endRef = useRef(null); const fileRef = useRef(null);
  const last = msgs.length ? msgs[msgs.length - 1].id : 0;

  async function poll() {
    try {
      const r = await fetch(`/api/chat/${id}?after=${last}`).then((x) => x.json());
      if (r.messages?.length) setMsgs((m) => [...m, ...r.messages.filter((n) => !m.some((o) => o.id === n.id))]);
      if (r.status) setStatus(r.status);
    } catch {}
  }
  useEffect(() => {
    const t = setInterval(() => { if (document.visibilityState === 'visible') poll(); }, 4000);
    return () => clearInterval(t);
  });
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }); }, [msgs.length]);

  async function send(extra = {}) {
    const body = text.trim();
    if (!body && !extra.file_path) return;
    setErr(''); setBusy('send');
    try { await api(`/api/chat/${id}`, { body: { body, ...extra } }); setText(''); await poll(); setStatus('open'); }
    catch (e) { setErr(e.message); } finally { setBusy(''); }
  }
  async function upload(file, name) {
    setErr(''); setBusy('upload');
    const form = new FormData(); form.append('file', file, name || file.name);
    try { const r = await api('/api/chat/upload', { form }); setBusy(''); await send({ file_path: r.path, file_kind: r.kind }); }
    catch (e) { setErr(e.message); setBusy(''); }
  }
  async function startRec() {
    setErr('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = MIME_EXT.find(([m]) => window.MediaRecorder?.isTypeSupported?.(m));
      const mr = new MediaRecorder(stream, type ? { mimeType: type[0] } : undefined);
      const chunks = [];
      mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (mr._cancel) return;
        const mime = mr.mimeType || type?.[0] || 'audio/webm';
        const ext = (MIME_EXT.find(([m]) => mime.startsWith(m)) || ['', '.webm'])[1];
        upload(new Blob(chunks, { type: mime }), `voice-note${ext}`);
      };
      mr.start(); setRec(mr); setSecs(0);
      const started = Date.now();
      mr._timer = setInterval(() => { const s = Math.floor((Date.now() - started) / 1000); setSecs(s); if (s >= 180) stopRec(mr); }, 500);
    } catch { setErr('Could not use the microphone. Allow microphone access for this app and try again.'); }
  }
  function stopRec(mr = rec, cancel = false) { if (!mr) return; clearInterval(mr._timer); mr._cancel = cancel; mr.stop(); setRec(null); }
  async function close() {
    if (!confirm('Close this conversation? It can be reopened by writing again.')) return;
    try { await api(`/api/chat/${id}`, { method: 'PATCH', body: { action: 'close' } }); setStatus('closed'); poll(); } catch (e) { setErr(e.message); }
  }

  return (
    <div className="chat">
      <div className="chat-msgs">
        {msgs.map((m) => (
          <div key={m.id} className={`bubble ${m.auto ? 'auto' : m.mine ? 'mine' : 'theirs'}`}>
            {!m.mine && !m.auto && <div className="who">{m.sender}</div>}
            {m.kind === 'image' && <a href={m.file} target="_blank" rel="noreferrer"><img src={m.file} alt="Photo" /></a>}
            {m.kind === 'voice' && <audio controls preload="none" src={m.file} />}
            {m.kind === 'pdf' && <a href={m.file} target="_blank" rel="noreferrer">{'\u{1F4CE}'} Open document</a>}
            {m.body && <div className="txt">{m.body}</div>}
            <div className="at">{time(m.at)}</div>
          </div>
        ))}
        <div ref={endRef} />
      </div>
      {status === 'closed' && <p className="small muted" style={{ textAlign: 'center' }}>This conversation is closed. {staff ? '' : 'Write below to reopen it.'}</p>}
      {err && <div className="err">{err}</div>}
      <div className="chat-input">
        {rec ? (
          <div className="rec">
            <span className="dot" /> Recording {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}
            <button className="btn ghost sm" onClick={() => stopRec(rec, true)}>Cancel</button>
            <button className="btn sm" onClick={() => stopRec(rec)}>Send</button>
          </div>
        ) : <>
          <button className="icon-btn" title="Photo or document" onClick={() => fileRef.current?.click()} disabled={!!busy}>{'\u{1F4CE}'}</button>
          <input ref={fileRef} type="file" accept="image/*,application/pdf" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) upload(f); }} />
          <textarea rows={1} value={text} placeholder={busy === 'upload' ? 'Sending file…' : `Message ${otherName || ''}`.trim()} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && window.innerWidth > 700) { e.preventDefault(); send(); } }} />
          {text.trim()
            ? <button className="btn sm" onClick={() => send()} disabled={!!busy}>Send</button>
            : <button className="icon-btn" title="Voice note" onClick={startRec} disabled={!!busy}>{'\u{1F3A4}'}</button>}
        </>}
      </div>
      {status === 'open' && <div style={{ textAlign: 'right', marginTop: 6 }}><button className="btn ghost sm" onClick={close}>Close conversation</button></div>}
    </div>
  );
}
