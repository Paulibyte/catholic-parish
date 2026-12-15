'use client';
// Upload/replace/remove the three hymns. Used by the parish admin and by the platform owner (diocese defaults).
import { useState } from 'react';

const HELP = {
  before: 'Plays before every prayer and the Rosary (members can turn hymns off). 20 to 40 seconds works well.',
  between: 'A short piece between the decades of the Rosary and the Divine Mercy Chaplet. 10 to 20 seconds.',
  after: 'Plays when a prayer or the Rosary is finished. 20 to 40 seconds.',
};
const LABEL = { before: 'Before prayers', between: 'Between decades', after: 'After prayers' };

export default function HymnSlots({ slots, upload, remove, defaults }) {
  const [titles, setTitles] = useState(Object.fromEntries(Object.entries(slots).map(([k, v]) => [k, v?.title || ''])));
  const [busy, setBusy] = useState(''); const [err, setErr] = useState('');
  async function go(fn, slot) {
    setBusy(slot); setErr('');
    try { await fn(); location.reload(); } catch (e) { setErr(e.message); setBusy(''); }
  }
  return (
    <>
      {Object.keys(LABEL).map((slot) => {
        const own = slots[slot];
        const def = defaults?.[slot];
        return (
          <div className="card" key={slot}>
            <h3>{'♫'} {LABEL[slot]}</h3>
            <p className="small muted">{HELP[slot]}</p>
            {own ? (
              <div style={{ marginBottom: 8 }}><b>{own.title}</b><audio controls preload="none" src={own.url} style={{ width: '100%', marginTop: 6 }} /></div>
            ) : def ? (
              <p className="small">Using the diocese hymn: <b>{def.title}</b><audio controls preload="none" src={def.url} style={{ width: '100%', marginTop: 6 }} /></p>
            ) : <p className="small muted">No hymn set.</p>}
            <label>Title</label>
            <input value={titles[slot]} onChange={(e) => setTitles({ ...titles, [slot]: e.target.value })} placeholder="e.g. Mary, Our Mother, Teach Us to Pray" />
            <label>{own ? 'Replace audio' : 'Upload audio'} (mp3, m4a, ogg or wav)</label>
            <input type="file" accept="audio/*" disabled={busy === slot}
              onChange={(e) => e.target.files[0] && go(() => upload(slot, e.target.files[0], titles[slot]), slot)} />
            {own && (
              <div className="row-actions">
                <button className="btn ghost sm" disabled={busy === slot} onClick={() => go(() => upload(slot, null, titles[slot]), slot)}>Save title</button>
                <button className="btn danger sm" disabled={busy === slot} onClick={() => go(() => remove(slot), slot)}>{defaults ? 'Use diocese hymn instead' : 'Remove'}</button>
              </div>
            )}
            {busy === slot && <p className="small">Saving&hellip;</p>}
          </div>
        );
      })}
      {err && <div className="err">{err}</div>}
    </>
  );
}
