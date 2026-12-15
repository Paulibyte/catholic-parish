'use client';
// Prayer reader with listening mode.
// - Natural AI voices (server /api/tts, cached) with the phone's own voice as fallback
// - Hymns: before the prayer, between decades ({t:'interlude'} blocks) and after the prayer
// - Highlights and scrolls to the line being prayed; bead dots count repetitions
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';

const RATES = [0.75, 0.9, 1, 1.15, 1.3];
const LATIN_NAMES = {
  'sign-of-the-cross': 'Signum Crucis', 'our-father': 'Pater Noster', 'hail-mary': 'Ave Maria', 'glory-be': 'Gloria Patri',
  'apostles-creed': 'Symbolum Apostolorum', 'hail-holy-queen': 'Salve Regina', 'fatima-prayer': 'Oratio Fatimae',
  'rosary-closing-prayer': 'Oratio', 'rosary-opening': 'Versiculi', memorare: 'Memorare', 'st-michael': 'Sancte Michael',
};

/**
 * Give every block an id and build the ordered list of lines to speak.
 * mode: 'en' | 'la' | 'both'. In 'both', Latin is shown and spoken, with the English below it as a translation.
 */
function prepare(blocks, mode) {
  let n = 0;
  const items = [];
  const parts = (b, ctx) => {
    const la = b.blocks_la;
    if (ctx.lang === 'en' || !la) return [{ lang: ctx.lang === 'la' && !la ? 'en' : (ctx.lang || 'en'), blocks: b.blocks, speak: true }];
    if (ctx.lang === 'la') return [{ lang: 'la', blocks: la, speak: true }];
    // top level: follow the chosen mode
    if (mode === 'la') return [{ lang: 'la', blocks: la, speak: true }];
    if (mode === 'both') return [{ lang: 'la', blocks: la, speak: true }, { lang: 'en', blocks: b.blocks, speak: false, trans: true }];
    return [{ lang: 'en', blocks: b.blocks, speak: true }];
  };
  const walk = (list, ctx) => list.map((b) => {
    const id = `b${n++}`;
    const out = { ...b, id };
    const rep = b.repeat || 1;
    const speak = ctx.speak !== false;
    const push = (text, r, of) => speak && text && items.push({ id, text, lang: ctx.lang || 'en', ...(of > 1 ? { beadKey: id, rep: r, of } : {}) });
    if (b.t === 'group') {
      out.parts = parts(b, ctx).map((part) => {
        const pctx = { lang: part.lang, speak: speak && part.speak };
        const loops = pctx.speak ? rep : 1;
        const start = n;
        let first, end;
        for (let r = 1; r <= loops; r++) {
          const before = items.length;
          n = start; // same ids for every repetition
          const kids = walk(part.blocks, pctx);
          if (r === 1) { first = kids; end = n; }
          for (let i = before; i < items.length; i++) {
            const it = items[i];
            if (b.title && !it.group) it.group = id;            // innermost named prayer is highlighted
            if (rep > 1 && !it.beadKey) Object.assign(it, { beadKey: id, rep: r, of: rep });
          }
        }
        n = end;
        return { lang: part.lang, trans: part.trans, blocks: first };
      });
      // Latin + English: put each English line right under its Latin line when the two versions line up.
      if (out.parts.length === 2) {
        const [L, E] = out.parts;
        const nr = (x) => x.t !== 'rubric';
        const Ls = L.blocks.filter(nr), Es = E.blocks.filter(nr);
        if (Ls.length === Es.length && Ls.every((x, i) => x.t === Es[i].t)) {
          const pair = new Map(Ls.map((x, i) => [x.id, Es[i]]));
          out.paired = L.blocks.map((x) => ({ la: x, en: pair.get(x.id) || null }));
        }
      }
      delete out.blocks; delete out.blocks_la;
    } else if (b.t === 'text' || b.t === 'scripture') for (let r = 1; r <= rep; r++) push(b.v, r, rep);
    else if (b.t === 'interlude') { if (speak) items.push({ id, song: 'between' }); }
    else if (b.t === 'heading') push(b.v, 1, 1);
    else if (b.t === 'vr') { push(b.v, 1, 1); push(b.r, 1, 1); }
    else if (b.t === 'q') { push(b.v, 1, 1); push(b.a, 1, 1); }
    return out;
  });
  const tree = walk(blocks, {});
  return { tree, items };
}

export default function Reader({ title, summary, blocks, prayerKey, audioUrl, prefs, parish, songs = {}, ttsOn, voices, latinVoices, latinAvailable }) {
  const [lang, setLang] = useState(latinAvailable ? prefs.prayer_lang || 'en' : 'en');
  const { tree, items } = useMemo(() => prepare(blocks, lang), [blocks, lang]);
  const [latinVoice, setLatinVoice] = useState(prefs.latin_voice || (ttsOn ? latinVoices[0].id : 'device'));
  const [voice, setVoice] = useState(prefs.voice || (ttsOn ? parish.default_voice : 'device'));
  const [rate, setRate] = useState(prefs.rate || 1);
  const [fav, setFav] = useState(prefs.favourites?.includes(prayerKey));
  const [state, setState] = useState('idle'); // idle | song | playing | paused
  const [idx, setIdx] = useState(-1);
  const [progress, setProgress] = useState({}); // groupOrBlockId -> beads done (manual or playback)
  const token = useRef(0);
  const audio = useRef(null);
  const idxRef = useRef(-1);
  const skip = useRef(false);
  const [songNow, setSongNow] = useState(null);
  const cur = items[idx];

  const [blocked, setBlocked] = useState(false);
  useEffect(() => () => stopAll(), []); // eslint-disable-line react-hooks/exhaustive-deps

  // Opened from a prayer alarm (?autoplay=1): play the parish song, then the prayer.
  useEffect(() => {
    const qs = new URLSearchParams(window.location.search);
    if (qs.get('autoplay') !== '1') return;
    qs.delete('autoplay');
    window.history.replaceState(null, '', window.location.pathname + (qs.toString() ? `?${qs}` : ''));
    const t = setTimeout(() => run(0, true), 500);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function stopAll() {
    token.current++;
    if (audio.current) { audio.current.pause(); audio.current.onended = null; audio.current.onerror = null; }
    if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.cancel();
  }

  const voiceFor = (it) => (it.lang === 'la' ? latinVoice : voice);
  const ttsUrl = (it) => `/api/tts?v=${encodeURIComponent(voiceFor(it))}&r=${rate}&t=${encodeURIComponent(it.text)}`;

  function playUrl(url, t) {
    return new Promise((resolve, reject) => {
      const a = audio.current || (audio.current = new Audio());
      a.onended = () => resolve();
      a.onerror = () => reject(new Error('audio'));
      a.src = url;
      a.play().catch(reject);
      skip.current = false;
      const check = setInterval(() => {
        if (token.current !== t || skip.current) { clearInterval(check); a.pause(); skip.current = false; resolve(); }
      }, 200);
      a.addEventListener('ended', () => clearInterval(check), { once: true });
    });
  }

  function speakDevice(text, t, lang = 'en') {
    return new Promise((resolve) => {
      const s = window.speechSynthesis;
      if (!s) return resolve();
      const u = new SpeechSynthesisUtterance(text);
      const vs = s.getVoices();
      const norm = (l) => (l || '').replace('_', '-');
      if (lang === 'la') { // Church Latin is read with Italian pronunciation
        u.lang = 'it-IT';
        u.voice = vs.find((v) => norm(v.lang) === 'la') || vs.find((v) => norm(v.lang).startsWith('it')) || null;
      } else {
        u.voice = vs.find((v) => norm(v.lang) === 'en-NG') || vs.find((v) => norm(v.lang) === 'en-GB') || vs.find((v) => norm(v.lang).startsWith('en')) || null;
      }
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
    if (withSong && prefs.play_song && songs.before) {
      setState('song'); setSongNow(songs.before.title);
      try { await playUrl(songs.before.url, t); }
      catch (e) { if (e?.name === 'NotAllowedError') { setBlocked(true); setState('idle'); return; } }
      setSongNow(null);
      if (token.current !== t) return;
    }
    setState('playing');
    if (audioUrl) { // Human recording replaces the voice for this prayer.
      try { await playUrl(audioUrl, t); } catch {}
      if (token.current === t) await afterHymn(t);
      return;
    }
    let aiOk = ttsOn;
    const useAI = (it) => aiOk && voiceFor(it) !== 'device';
    for (let i = from; i < items.length; i++) {
      if (token.current !== t) return;
      idxRef.current = i; setIdx(i);
      const it = items[i];
      if (it.song) { // hymn between decades
        if (prefs.play_song && prefs.song_breaks !== false && songs.between) {
          setState('song'); setSongNow(songs.between.title);
          try { await playUrl(songs.between.url, t); } catch {}
          setSongNow(null);
          if (token.current !== t) return;
          setState('playing');
        }
        continue;
      }
      if (it.beadKey) setProgress((p) => ({ ...p, [it.beadKey]: it.rep - 1 }));
      document.getElementById(it.group || it.id)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (useAI(it)) {
        const nx = items[i + 1];
        if (nx && useAI(nx)) fetch(ttsUrl(nx)).catch(() => {}); // warm the next line
        try { await playUrl(ttsUrl(it), t); }
        catch (e) {
          if (e?.name === 'NotAllowedError') { setBlocked(true); setState('idle'); setIdx(-1); return; }
          aiOk = false; if (token.current === t) await speakDevice(it.text, t, it.lang);
        }
      } else await speakDevice(it.text, t, it.lang);
      if (token.current !== t) return;
      if (it.beadKey) setProgress((p) => ({ ...p, [it.beadKey]: it.rep }));
      await new Promise((r) => setTimeout(r, 350));
    }
    if (token.current === t) await afterHymn(t);
  }

  async function afterHymn(t) {
    setIdx(-1); idxRef.current = -1;
    if (prefs.play_song && songs.after) {
      setState('song'); setSongNow(songs.after.title);
      try { await playUrl(songs.after.url, t); } catch {}
      setSongNow(null);
    }
    if (token.current === t) finish();
  }
  function finish() { setState('idle'); setIdx(-1); idxRef.current = -1; setSongNow(null); }
  function onPlay() {
    setBlocked(false);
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
  function changeLatinVoice(v) { onStop(); setLatinVoice(v); savePref({ latin_voice: v }); }
  function changeLang(l) { onStop(); setLang(l); setProgress({}); savePref({ prayer_lang: l }); }
  function changeRate(r) { onStop(); setRate(r); savePref({ rate: r }); }
  function toggleFav() { const on = !fav; setFav(on); savePref({ favourite: { key: prayerKey, on } }); }

  const firstItemOf = (id) => items.findIndex((x) => x.id === id || x.group === id || x.beadKey === id);
  const beads = (id, total) => (
    <span className="beads" aria-label={`${progress[id] || 0} of ${total}`}>
      {Array.from({ length: total }, (_, k) => (
        <button key={k} className={`bead ${k < (progress[id] || 0) ? 'done' : ''}`} title="Tap to count"
          onClick={() => setProgress((p) => ({ ...p, [id]: (p[id] || 0) === k + 1 ? k : k + 1 }))} />
      ))}
    </span>
  );

  function renderBlock(b, inNamed) {
    const now = !inNamed && cur && cur.id === b.id ? ' now' : '';
    const click = () => { const i = firstItemOf(b.id); if (i >= 0 && state !== 'idle') startAt(i); };
    switch (b.t) {
      case 'heading': return <div key={b.id} id={b.id} className={`blk h${b.big ? ' big' : ''}${now}`} onClick={click}>{b.v}</div>;
      case 'rubric': return <div key={b.id} id={b.id} className="blk rub">{b.v}</div>;
      case 'scripture': return (
        <div key={b.id} id={b.id} className={`blk scr${now}`} onClick={click}>
          {b.verses.map((x) => <span key={x.n}><sup>{x.short}</sup>{x.text} </span>)}
        </div>
      );
      case 'interlude': return (prefs.play_song && prefs.song_breaks !== false && songs.between)
        ? <div key={b.id} id={b.id} className={`blk rub${now}`}>{'\u266B'} {songs.between.title}</div> : null;
      case 'vr': return <div key={b.id} id={b.id} className={`blk vr${now}`} onClick={click}><div className="v">{b.v}</div><div className="r">{b.r}</div></div>;
      case 'q': return <div key={b.id} id={b.id} className={`blk${now}`} onClick={click}><div className="q">{b.v}</div><div className="a">{b.a}</div></div>;
      case 'group': {
        const named = Boolean(b.title);
        const active = named && !inNamed && cur && cur.group === b.id;
        const showLatinTitle = b.parts.some((p) => p.lang === 'la' && !p.trans);
        return (
          <div key={b.id} id={b.id} className={`blk grp${active ? ' now' : ''}`} onClick={named ? click : undefined}>
            {(named || b.repeat > 1) && (
              <div className="grp-t">{named && b.title}{showLatinTitle && named && LATIN_NAMES[b.key] && <span className="la-name">{LATIN_NAMES[b.key]}</span>}
                {b.repeat > 1 && <> &times;{b.repeat} {beads(b.id, b.repeat)}</>}</div>
            )}
            {b.paired
              ? b.paired.map(({ la, en }) => (
                  <Fragment key={la.id}>
                    <div className="latin">{renderBlock(la, inNamed || named)}</div>
                    {en && <div className="trans">{renderBlock(en, true)}</div>}
                  </Fragment>
                ))
              : b.parts.map((part, k) => (
                  <div key={k} className={part.trans ? 'trans' : part.lang === 'la' ? 'latin' : undefined}>
                    {part.blocks.map((c) => renderBlock(c, inNamed || named))}
                  </div>
                ))}
          </div>
        );
      }
      default: return (
        <div key={b.id} id={b.id} className={`blk${b.meditation ? ' med' : ''}${now}`} onClick={click}>
          {b.repeat > 1 && <div className="grp-t">&times;{b.repeat} {beads(b.id, b.repeat)}</div>}
          {b.v}
        </div>
      );
    }
  }

  const status = state === 'song' ? `♫ ${songNow || 'Hymn'}`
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
      {latinAvailable && !audioUrl && (
        <div className="chips" style={{ margin: '4px 0 10px' }} role="group" aria-label="Language">
          {[['en', 'English'], ['la', 'Latin'], ['both', 'Latin + English']].map(([k, l]) => (
            <button key={k} className={`chip ${lang === k ? 'on' : ''}`} onClick={() => changeLang(k)}>{l}</button>
          ))}
        </div>
      )}
      {audioUrl && <p className="small"><span className="badge">Recorded by the parish</span></p>}
      {blocked && (
        <button className="btn gold block" style={{ fontSize: '1.1rem', padding: 16, margin: '6px 0 14px' }} onClick={() => { setBlocked(false); run(0, true); }}>
          &#9654; Tap to begin praying
        </button>
      )}
      <div className={`reader sz-${prefs.text_size || 'md'}`}>{tree.map((b) => renderBlock(b, false))}</div>

      <div className="player">
        <div className="in">
          <button className="play" onClick={onPlay} aria-label={state === 'playing' || state === 'song' ? 'Pause' : 'Play'}>
            {state === 'playing' || state === 'song' ? '❚❚' : '▶'}
          </button>
          <div className="meta"><b>{title}</b>{status}</div>
          {!audioUrl && state !== 'song' && (
            <>
              {lang === 'en' ? (
                <select value={voice} onChange={(e) => changeVoice(e.target.value)} aria-label="Voice">
                  {ttsOn && voices.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
                  <option value="device">Phone voice</option>
                </select>
              ) : (
                <select value={latinVoice} onChange={(e) => changeLatinVoice(e.target.value)} aria-label="Latin voice">
                  {ttsOn && latinVoices.map((v) => <option key={v.id} value={v.id}>{v.label} (Latin)</option>)}
                  <option value="device">Phone voice</option>
                </select>
              )}
              <select value={rate} onChange={(e) => changeRate(Number(e.target.value))} aria-label="Speed">
                {RATES.map((r) => <option key={r} value={r}>{r}&times;</option>)}
              </select>
            </>
          )}
          {state === 'song' && <button className="x" style={{ fontSize: '.8rem', fontWeight: 600 }} onClick={() => { skip.current = true; }}>Skip &#9197;</button>}
          {state !== 'idle' && <button className="x" onClick={onStop} aria-label="Stop">&#x2715;</button>}
        </div>
      </div>
    </div>
  );
}
