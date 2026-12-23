'use client';
import { useRef, useState } from 'react';

const SAMPLE = 'Hail Mary, full of grace, the Lord is with thee. Blessed art thou among women, and blessed is the fruit of thy womb, Jesus.';

/** Parish Admin: choose up to `max` natural voices for members, in order, and mark one as the default. */
export default function VoicePicker({ catalogue, chosen, setChosen, defaultVoice, setDefault, max, ttsOn }) {
  const [playing, setPlaying] = useState(''); const [note, setNote] = useState('');
  const audio = useRef(null);
  const byId = Object.fromEntries(catalogue.map((v) => [v.id, v]));
  const groups = [...new Set(catalogue.map((v) => v.accent))];

  function toggle(id) {
    setNote('');
    if (chosen.includes(id)) {
      if (chosen.length === 1) return setNote('Keep at least one voice.');
      const next = chosen.filter((x) => x !== id); setChosen(next);
      if (defaultVoice === id) setDefault(next[0]);
    } else {
      if (chosen.length >= max) return setNote(`You can offer up to ${max} voices. Untick one first.`);
      setChosen([...chosen, id]);
    }
  }
  const move = (i, d) => { const n = [...chosen]; [n[i], n[i + d]] = [n[i + d], n[i]]; setChosen(n); };

  async function preview(id) {
    if (!ttsOn) return setNote('Natural voices are off until the Azure Speech key is added on the server.');
    audio.current?.pause();
    if (playing === id) return setPlaying('');
    setPlaying(id);
    const a = new Audio(`/api/tts?v=${encodeURIComponent(id)}&r=0.9&t=${encodeURIComponent(SAMPLE)}`);
    audio.current = a; a.onended = a.onerror = () => setPlaying('');
    a.play().catch(() => setPlaying(''));
  }

  return (
    <div style={{ marginTop: 14 }}>
      <label>Voices for prayers and the Rosary ({chosen.length} of {max})</label>
      <p className="small muted" style={{ marginTop: 0 }}>Members choose from these in the prayer player. The order here is the order they see; the one marked &ldquo;Default&rdquo; is used until a member picks their own.</p>
      <ol style={{ paddingLeft: 20, margin: '6px 0 12px' }}>
        {chosen.map((id, i) => byId[id] && (
          <li key={id} style={{ marginBottom: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <b>{byId[id].label}</b> <span className="small muted">{byId[id].accent} {byId[id].gender}</span>
                <label className="small" style={{ margin: "0 0 0 8px", display: "inline-flex", alignItems: "center", gap: 4, fontWeight: 400 }}><input type="radio" name="defvoice" style={{ width: "auto", margin: 0 }} checked={defaultVoice === id} onChange={() => setDefault(id)} /> Default</label>
              </div>
              <span style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                <button type="button" className="btn ghost small" onClick={() => preview(id)} aria-label={`Listen to ${byId[id].label}`}>{playing === id ? '■' : '▶'}</button>
                <button type="button" className="btn ghost small" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">↑</button>
                <button type="button" className="btn ghost small" disabled={i === chosen.length - 1} onClick={() => move(i, 1)} aria-label="Move down">↓</button>
              </span>
            </div>
          </li>
        ))}
      </ol>
      <details>
        <summary className="small" style={{ cursor: 'pointer' }}>Change which voices are offered</summary>
        {groups.map((g) => (
          <div key={g} style={{ marginTop: 8 }}>
            <div className="small muted"><b>{g}</b></div>
            {catalogue.filter((v) => v.accent === g).map((v) => (
              <div key={v.id} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <label className="check" style={{ margin: '3px 0', flex: 1 }}>
                  <input type="checkbox" checked={chosen.includes(v.id)} onChange={() => toggle(v.id)} /> {v.label} <span className="small muted">&ndash; {v.gender}, {v.desc.toLowerCase()}</span>
                </label>
                <button type="button" className="btn ghost small" onClick={() => preview(v.id)} aria-label={`Listen to ${v.label}`}>{playing === v.id ? '■' : '▶'}</button>
              </div>
            ))}
          </div>
        ))}
      </details>
      {note && <p className="small" style={{ color: 'var(--danger, #b00020)' }}>{note}</p>}
    </div>
  );
}
