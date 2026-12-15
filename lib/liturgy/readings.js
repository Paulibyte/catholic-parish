// Mass readings for a liturgical day: picks the lectionary entry, then fetches the Bible text.
import fs from 'node:fs';
import path from 'node:path';
import { passage } from '../bible.js';

let LEC;
const lec = () => (LEC ||= JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data/liturgy/lectionary-en.json'), 'utf8')));

function find(key, day) {
  if (!key) return null;
  const L = lec();
  const sunday = L[`dominicale_et_festivum_${day.sundayCycle}`];
  if (sunday?.[key]) return sunday[key];
  if (key.startsWith('OrdWeekday')) return L[`feriale_per_annum_${day.weekdayCycle}`]?.[key] || null;
  for (const sec of ['feriale_tempus_adventus', 'feriale_tempus_nativitatis', 'feriale_tempus_quadragesimae', 'feriale_tempus_paschatis', 'sanctorum']) {
    if (L[sec]?.[key]) return L[sec][key];
  }
  return null;
}

const SET_LABEL = {
  vigil: 'Vigil Mass', night: 'Mass during the Night', dawn: 'Mass at Dawn', day: 'Mass during the Day',
  schema_one: 'First Mass', schema_two: 'Second Mass', schema_three: 'Third Mass',
  easter_vigil: 'Easter Vigil', evening: 'Evening Mass',
};
const ORDINALS = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth'];
function label(key) {
  if (key === 'palm_gospel') return 'Gospel at the Procession with Palms';
  if (key === 'gospel_acclamation') return 'Gospel Acclamation';
  if (key === 'gospel') return 'Gospel';
  if (key === 'epistle') return 'Epistle';
  if (key === 'sequence') return 'Sequence';
  const m = key.match(/^(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth)_reading$/);
  if (m) return `${m[1][0].toUpperCase()}${m[1].slice(1)} Reading`;
  const p = key.match(/^responsorial_psalm(?:_(\d+))?$/);
  if (p) return p[1] ? `Responsorial Psalm (after the ${ORDINALS[Number(p[1])]} Reading)` : 'Responsorial Psalm';
  return key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
const ORDER = ['palm_gospel', 'first_reading', 'responsorial_psalm', 'second_reading', 'responsorial_psalm_2', 'third_reading', 'responsorial_psalm_3',
  'fourth_reading', 'responsorial_psalm_4', 'fifth_reading', 'responsorial_psalm_5', 'sixth_reading', 'responsorial_psalm_6',
  'seventh_reading', 'responsorial_psalm_7', 'epistle', 'responsorial_psalm_epistle', 'sequence', 'gospel_acclamation', 'gospel'];

function toSet(obj, setLabel) {
  const keys = Object.keys(obj).sort((a, b) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99));
  const items = [];
  for (const k of keys) {
    const v = obj[k];
    if (typeof v !== 'string' || !v.trim()) continue;
    const [ref, ...alts] = v.split('|').map((x) => x.trim()).filter(Boolean);
    items.push({ kind: k, label: label(k), ref, alts });
  }
  return { label: setLabel, items };
}

function setsFrom(entry) {
  if (!entry) return [];
  const nested = Object.values(entry).some((v) => v && typeof v === 'object');
  if (!nested) return [toSet(entry, null)];
  return Object.entries(entry).filter(([, v]) => v && typeof v === 'object').map(([k, v]) => toSet(v, SET_LABEL[k] || label(k)));
}

/**
 * Readings for a calendar day (from calendarForYear). Returns { sets: [...], note, alternative }.
 * alternative = proper readings of a memorial (optional), when they exist.
 */
export function readingsFor(day, override) {
  if (override?.items?.length) {
    return { sets: [{ label: null, items: override.items.map((it) => ({ kind: it.kind || 'reading', label: it.label || 'Reading', ref: it.ref, text: it.text, alts: [] })) }], note: override.note || null, overridden: true };
  }
  const c = day.celebration;
  let note = null, alternative = null, entry = null;
  if (c.type === 'sanctorale' && c.rank <= 8) {
    entry = find(c.key, day);
    if (!entry) {
      entry = find(day.weekday.readingsKey, day);
      note = `Proper readings for ${c.name} are not in the app's lectionary yet. The readings of the day are shown; your parish may use the proper readings from the Missal.`;
    }
  } else if (c.type === 'sanctorale') {           // memorial: weekday readings, proper ones optional
    entry = find(day.weekday.readingsKey, day);
    const proper = find(c.key, day);
    if (proper) alternative = { label: `Readings proper to the memorial of ${c.name}`, sets: setsFrom(proper) };
  } else {
    entry = find(c.key === day.weekday.key ? day.weekday.readingsKey : c.key, day) || find(day.weekday.readingsKey, day);
  }
  const sets = setsFrom(entry);
  if (day.alsoReadings) { // Holy Thursday: Chrism Mass in the morning
    const chrism = find(day.alsoReadings, day);
    if (chrism) { sets.forEach((s) => (s.label ||= 'Evening Mass of the Lord’s Supper')); sets.unshift(...setsFrom(chrism).map((s) => ({ ...s, label: 'Chrism Mass' }))); }
  }
  if (c.key === 'GoodFri') note = 'Celebration of the Lord’s Passion (no Mass is celebrated today).';
  return { sets, note, alternative };
}

/** Turn one reading into reader blocks (Bible text, with the people's responses). */
export function readingBlocks(item, { lent = false } = {}) {
  const blocks = [{ t: 'heading', v: `${item.label} · ${item.ref}` }];
  if (item.text) {
    for (const para of String(item.text).split(/\n\s*\n/)) if (para.trim()) blocks.push({ t: 'text', v: para.trim() });
    return blocks;
  }
  const passages = passage(item.ref, 'web');
  for (const p of passages) {
    if (p.translation === 'dra') blocks.push({ t: 'rubric', v: `${p.ref} (Douay-Rheims)` });
    // group verses into short paragraphs so listening flows naturally
    let chunk = [];
    const flush = () => { if (chunk.length) { blocks.push({ t: 'scripture', verses: chunk, v: chunk.map((x) => x.text).join(' ') }); chunk = []; } };
    for (const v of p.verses) { chunk.push({ n: `${v.c}:${v.v}`, short: v.v, text: v.text }); if (chunk.reduce((a, x) => a + x.text.length, 0) > 420) flush(); }
    flush();
  }
  if (!passages.some((p) => p.verses.length)) blocks.push({ t: 'rubric', v: 'Text not available for this reference.' });
  if (item.kind === 'gospel_acclamation') blocks.splice(1, 0, { t: 'rubric', v: lent ? 'Praise to you, Lord Jesus Christ, King of endless glory!' : 'Alleluia, alleluia!' });
  else if (item.kind === 'gospel' || item.kind === 'palm_gospel') blocks.push({ t: 'vr', v: 'The Gospel of the Lord.', r: 'Praise to you, Lord Jesus Christ.' });
  else if (!item.kind.startsWith('responsorial_psalm')) blocks.push({ t: 'vr', v: 'The word of the Lord.', r: 'Thanks be to God.' });
  return blocks;
}
