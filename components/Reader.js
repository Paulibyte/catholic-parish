'use client';
// Prayer reader with listening mode.
// - Natural AI voices (server /api/tts, cached) with the phone's own voice as fallback
// - Optional parish song before the prayer
// - Highlights and scrolls to the line being prayed; bead dots count repetitions
import { useEffect, useMemo, useRef, useState } from 'react';

const RATES = [0.75, 0.9, 1, 1.15, 1.3];

/** Give every block an id and build the ordered list of things to speak. */
function prepare(blocks) {
  let n = 0;
  const items = [];
  const walk = (list, ctx) => list.map((b) => {
    const id = `b${n++}`;
    const out = { ...b, id };
    const rep = b.repeat || 1;
    const push = (text, r) => text && items.push({ id, text, rep: r, of: rep, ...ctx });
    if (b.t === 'group') {
      // Render children once; speak them `repeat` times.
      const start = n;
      let first, end;
      for (let r = 1; r <= rep; r++) {
        const before = items.length;
        n = start; // same ids for every repetition
        const kids = walk(b.blocks, {});
        if (r === 1) { first = kids; end = n; }
        for (let i = before; i < items.length; i++) { items[i].group = id; items[i].rep = r; items[i].of = rep; }
      }
      n = end;
      out.blocks = first;
    } else if (b.t === 'text') for (let r = 1; r <= rep; r++) push(b.v, r);
    else if (b.t === 'heading') push(b.v, 1);
    else if (b.t === 'vr') { push(b.v, 1); push(b.r, 1); }
    else if (b.t === 'q') { push(b.v, 1); push(b.a, 1); }
    return out;
  });
  const tree = walk(blocks, {});
  return { tree, items };
}

export default function Reader({ title, summary, blocks, prayerKey, audioUrl, prefs, parish, ttsOn, voices }) {
  const { tree, items } = useMemo(() => prepare(blocks), [blocks]);
  const [voice, setVoice] = useState(prefs.voice || (ttsOn ? parish.default_voice : 'device'));
  const [rate, setRate] = useState(prefs.rate || 1);
  const [fav, setFav] = useState(prefs.favourites?.includes(prayerKey));
  const [state, setState] = useState('idle'); // idle | song | playing | paused
  const [idx, setIdx] = useState(-1);
  const [progress, setProgress] = useState({}); // groupOrBlockId -> beads done (manual or playback)
  const token = useRef(0);
  const audio = useRef(null);
  const idxRef = useRef(-1);
  const useAI = ttsOn && voice !== 'device';
  const cur = items[idx];

  useEffect(() => () => stopAll(), []); // eslint-disable-line react-hooks/exhaustive-deps

  function stopAll() {
    token.current++;
    if (audio.current) { audio.current.pause(); audio.current.onended = null; audio.current.onerror = null; }
    if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.cancel();
  }

  const ttsUrl = (text) => `/api/tts?v=${encodeURIComponent(voice)}&r=${rate}&t=${encodeURIComponent(text)}`;

  function playUrl(url, t) {
    return new Promise((resolve, reject) => {
      const a = audio.current || (audio.current = new Audio());
      a.onended = () => resolve();
      a.onerror = () => reject(new Error('audio'));
      a.src = url;
      a.play().catch(reject);
      const check = setInterval(() => { if (token.current !== t) { clearInterval(check); a.pause(); resolve(); } }, 200);
      a.addEventListener('ended', () => clearInterval(check), { once: true });
    });
  }

  function speakDevice(text, t) {
    return new Promise((resolve) => {
      const s = window.speechSynthesis;
      if (!s) return resolve();
      const u = new SpeechSynthesisUtterance(text);
      const vs = s.getVoices();
      u.voice = vs.find((v) => v.lang === 'en-NG') || vs.find((v) => v.lang === 'en-GB') || vs.find((v) => v.lang?.startsWith('en')) || null;
      u.rate = rate;
      u.onend = u.onerror = () => resolve();
      s.speak(u);
      const check = setInterval(() => { if (token.current !== t) { clearInterval(check); s.cancel(); resolve(); } }, 200);
      u.addEventListener('end', () => clearInterval(check));
    });
  }

  async function run(from, withSong) {
    stopAll();
    const t = token.current;
    if (withSong && prefs.play_song && parish.song_url) {
      setState('song');
      try { await playUrl(parish.song_url, t); } catch {}
      if (token.current !== t) return;
    }
    setState('playing');
    if (audioUrl) { // Human recording replaces the voice for this prayer.
      try { await playUrl(audioUrl, t); } catch {}
      if (token.current === t) finish();
      return;
    }
    let ai = useAI;
    for (let i = from; i < items.length; i++) {
      if (token.current !== t) return;
      idxRef.current = i; setIdx(i);
      const it = items[i];
      if (it.of > 1) setProgress((p) => ({ ...p, [it.group || it.id]: it.rep - 1 }));
      document.getElementById(it.id)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (ai) {
        if (items[i + 1]) fetch(ttsUrl(items[i + 1].text)).catch(() => {}); // warm the next line
        try { await playUrl(ttsUrl(it.text), t); }
        catch { ai = false; if (token.current === t) await speakDevice(it.text, t); }
      } else await speakDevice(it.text, t);
      if (token.current !== t) return;
      if (it.of > 1) setProgress((p) => ({ ...p, [it.group || it.id]: it.rep }));
      await new Promise((r) => setTimeout(r, 350));
    }
    if (token.current === t) finish();
  }

  function finish() { setState('idle'); setIdx(-1); idxRef.current = -1; }
  function onPlay() {
    if (state === 'playing' || state === 'song') { stopAll(); setState('paused'); return; }
    if (state === 'paused') return run(Math.max(0, idxRef.current), false);
    setProgress({});
    run(0, true);
  }
  function onStop() { stopAll(); finish(); }
  function startAt(i) { if (!audioUrl) run(i, false); }

  async function savePref(body) {
    fetch('/api/me/prefs', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => {});
  }
  function changeVoice(v) { onStop(); setVoice(v); savePref({ voice: v }); }
  function changeRate(r) { onStop(); setRate(r); savePref({ rate: r }); }
  function toggleFav() { const on = !fav; setFav(on); savePref({ favourite: { key: prayerKey, on } }); }

  const firstItemOf = (id) => items.findIndex((x) => x.id === id || x.group === id);
  const beads = (id, total) => (
    <span className="beads" aria-label={`${progress[id] || 0} of ${total}`}>
      {Array.from({ length: total }, (_, k) => (
        <button key={k} className={`bead ${k < (progress[id] || 0) ? 'done' : ''}`} title="Tap to count"
          onClick={() => setProgress((p) => ({ ...p, [id]: (p[id] || 0) === k + 1 ? k : k + 1 }))} />
      ))}
    </span>
  );

  function renderBlock(b, inGroup) {
    const now = cur && (cur.id === b.id) ? ' now' : '';
    const click = () => { const i = firstItemOf(b.id); if (i >= 0 && state !== 'idle') startAt(i); };
    switch (b.t) {
      case 'heading': return <div key={b.id} id={b.id} className={`blk h${b.big ? ' big' : ''}${now}`} onClick={click}>{b.v}</div>;
      case 'rubric': return <div key={b.id} id={b.id} className="blk rub">{b.v}</div>;
      case 'vr': return <div key={b.id} id={b.id} className={`blk vr${now}`} onClick={click}><div className="v">{b.v}</div><div className="r">{b.r}</div></div>;
      case 'q': return <div key={b.id} id={b.id} className={`blk${now}`} onClick={click}><div className="q">{b.v}</div><div className="a">{b.a}</div></div>;
      case 'group': {
        const active = cur && cur.group === b.id;
        return (
          <div key={b.id} id={b.id} className={`blk${active && !inGroup ? ' now' : ''}`} onClick={click}>
            <div className="grp-t">{b.title}{b.repeat > 1 && <> &times;{b.repeat} {beads(b.id, b.repeat)}</>}</div>
            {b.blocks.map((c) => renderBlock({ ...c, id: c.id }, true))}
          </div>
        );
      }
      default: return (
        <div key={b.id} id={b.id} className={`blk${b.meditation ? ' med' : ''}${inGroup ? '' : now}`} onClick={click}>
          {b.repeat > 1 && <div className="grp-t">&times;{b.repeat} {beads(b.id, b.repeat)}</div>}
          {b.v}
        </div>
      );
    }
  }

  const status = state === 'song' ? `♫ ${parish.song_title || 'Parish song'}`
    : cur ? (cur.of > 1 ? `${cur.rep} of ${cur.of}` : 'Praying…') : state === 'paused' ? 'Paused' : 'Tap play to listen';

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
        <div style={{ flex: 1 }}>
          <h1>{title}</h1>
          {summary && <p className="muted small">{summary}</p>}
        </div>
        {prayerKey && <button className="btn ghost sm" onClick={toggleFav} aria-pressed={fav} title="Favourite">{fav ? '★' : '☆'}</button>}
      </div>
      {audioUrl && <p className="small"><span className="badge">Recorded by the parish</span></p>}
      <div className={`reader sz-${prefs.text_size || 'md'}`}>{tree.map((b) => renderBlock(b, false))}</div>

      <div className="player">
        <div className="in">
          <button className="play" onClick={onPlay} aria-label={state === 'playing' || state === 'song' ? 'Pause' : 'Play'}>
            {state === 'playing' || state === 'song' ? '❚❚' : '▶'}
          </button>
          <div className="meta"><b>{title}</b>{status}</div>
          {!audioUrl && (
            <>
              <select value={voice} onChange={(e) => changeVoice(e.target.value)} aria-label="Voice">
                {ttsOn && voices.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
                <option value="device">Phone voice</option>
              </select>
              <select value={rate} onChange={(e) => changeRate(Number(e.target.value))} aria-label="Speed">
                {RATES.map((r) => <option key={r} value={r}>{r}&times;</option>)}
              </select>
            </>
          )}
          {state !== 'idle' && <button className="x" onClick={onStop} aria-label="Stop">&#x2715;</button>}
        </div>
      </div>
    </div>
  );
}
