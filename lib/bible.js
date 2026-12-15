// Built-in Bibles (public domain): World English Bible British Edition with the Catholic books ("web";
// God's name rendered "the LORD") and Douay-Rheims 1899 ("dra").
// Also resolves lectionary references such as "Psalm 25:4-5, 8-9, 10, 14" or "Joel 1:13-15; 2:1-2".
// Lectionary references use the Hebrew/NAB verse numbering for the Old Testament; we convert to the
// English numbering of the World English Bible with data/bible/heb2web.json (built by aligning the two).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const DIR = path.join(process.cwd(), 'data/bible');
const g = globalThis;
g.__bibles ||= {};

export const TRANSLATIONS = {
  web: { id: 'web', name: 'World English Bible, British Edition', short: 'WEBBE' },
  dra: { id: 'dra', name: 'Douay-Rheims (1899)', short: 'DRA' },
};

export function bible(id = 'web') {
  if (!TRANSLATIONS[id]) id = 'web';
  if (!g.__bibles[id]) g.__bibles[id] = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(DIR, `${id}.json.gz`))).toString('utf8'));
  return g.__bibles[id];
}
let HEB2WEB;
const heb2web = () => (HEB2WEB ||= JSON.parse(fs.readFileSync(path.join(DIR, 'heb2web.json'), 'utf8')));

// Catholic book order. names[0] is the display name; the rest are accepted when reading references.
export const BOOKS = [
  ['GEN', 'Genesis'], ['EXO', 'Exodus'], ['LEV', 'Leviticus'], ['NUM', 'Numbers'], ['DEU', 'Deuteronomy'],
  ['JOS', 'Joshua'], ['JDG', 'Judges'], ['RUT', 'Ruth'], ['1SA', '1 Samuel'], ['2SA', '2 Samuel'], ['1KI', '1 Kings'], ['2KI', '2 Kings'],
  ['1CH', '1 Chronicles'], ['2CH', '2 Chronicles'], ['EZR', 'Ezra'], ['NEH', 'Nehemiah'], ['TOB', 'Tobit'], ['JDT', 'Judith'],
  ['EST', 'Esther'], ['1MA', '1 Maccabees'], ['2MA', '2 Maccabees'], ['JOB', 'Job'], ['PSA', 'Psalms', 'Psalm'],
  ['PRO', 'Proverbs'], ['ECC', 'Ecclesiastes'], ['SNG', 'Song of Songs', 'Song of Solomon'], ['WIS', 'Wisdom'], ['SIR', 'Sirach', 'Ecclesiasticus'],
  ['ISA', 'Isaiah'], ['JER', 'Jeremiah'], ['LAM', 'Lamentations'], ['BAR', 'Baruch'], ['EZK', 'Ezekiel'], ['DAN', 'Daniel'],
  ['HOS', 'Hosea'], ['JOL', 'Joel'], ['AMO', 'Amos'], ['OBA', 'Obadiah'], ['JON', 'Jonah'], ['MIC', 'Micah'], ['NAM', 'Nahum'],
  ['HAB', 'Habakkuk'], ['ZEP', 'Zephaniah'], ['HAG', 'Haggai'], ['ZEC', 'Zechariah'], ['MAL', 'Malachi'],
  ['MAT', 'Matthew'], ['MRK', 'Mark'], ['LUK', 'Luke'], ['JHN', 'John'], ['ACT', 'Acts', 'Acts of the Apostles'], ['ROM', 'Romans'],
  ['1CO', '1 Corinthians'], ['2CO', '2 Corinthians'], ['GAL', 'Galatians'], ['EPH', 'Ephesians'], ['PHP', 'Philippians'], ['COL', 'Colossians'],
  ['1TH', '1 Thessalonians'], ['2TH', '2 Thessalonians'], ['1TI', '1 Timothy'], ['2TI', '2 Timothy'], ['TIT', 'Titus'], ['PHM', 'Philemon'],
  ['HEB', 'Hebrews'], ['JAS', 'James'], ['1PE', '1 Peter'], ['2PE', '2 Peter'], ['1JN', '1 John'], ['2JN', '2 John'], ['3JN', '3 John'],
  ['JUD', 'Jude'], ['REV', 'Revelation', 'Apocalypse'],
].map(([code, ...names], i) => ({ code, name: names[0], names, order: i, testament: i < 46 ? 'OT' : 'NT' }));
// In the World English Bible the Greek text of Esther is a separate book; list it after Esther.
const EXTRA = [['ESG', 'Esther (Greek, with additions)', 'EST']];
for (const [code, name, after] of EXTRA.reverse()) {
  const i = BOOKS.findIndex((b) => b.code === after);
  BOOKS.splice(i + 1, 0, { code, name, names: [name], testament: 'OT', extra: true, onlyIn: 'web' });
}
export const BOOK = Object.fromEntries(BOOKS.map((b) => [b.code, b]));
const NAME2CODE = Object.fromEntries(BOOKS.filter((b) => !b.extra).flatMap((b) => b.names.map((n) => [n.toLowerCase(), b.code])));
const NAMES_BY_LENGTH = Object.keys(NAME2CODE).sort((a, b) => b.length - a.length);
const SINGLE_CHAPTER = new Set(['OBA', 'PHM', '2JN', '3JN', 'JUD']);
const PROTO_OT = new Set(BOOKS.filter((b) => b.testament === 'OT' && !b.extra && !['TOB', 'JDT', '1MA', '2MA', 'WIS', 'SIR', 'BAR'].includes(b.code)).map((b) => b.code));

export function chaptersOf(code, id = 'web') {
  const b = bible(id)[code];
  return b ? Object.keys(b).map(Number).sort((x, y) => x - y) : [];
}

/**
 * Parse a lectionary reference into passages: [{ book, label, items: [{c1,v1,c2,v2}] }]
 * Handles "Cf." prefixes, verse letters (14b), lists (4-5, 8-9), chapter jumps (3:9-15, 32-4:4),
 * several chapters (Joel 1:13-15; 2:1-2) and book changes (John 1:7; Luke 1:17).
 */
export function parseRef(input) {
  let s = String(input || '').replace(/^\s*cf\.\s*/i, '').replace(/[–—]/g, '-').trim();
  s = s.replace(/(\d+:\d+)-(\d+):(\d+)-(\d+)/g, '$1-$2:$4'); // source typo "1:1-2:1-2" means "1:1-2:2"
  const out = [];
  let cur = null, chapter = null;
  for (let part of s.split(';')) {
    part = part.trim().replace(/^cf\.\s*/i, '');
    if (!part) continue;
    const lower = part.toLowerCase();
    const name = NAMES_BY_LENGTH.find((n) => lower.startsWith(n + ' ') || lower === n);
    if (name) {
      cur = { book: NAME2CODE[name], label: '', items: [] }; out.push(cur); part = part.slice(name.length).trim();
      chapter = SINGLE_CHAPTER.has(cur.book) && !/^\d+:/.test(part) ? 1 : null;
    }
    if (!cur) return [];
    cur.label += (cur.label ? '; ' : '') + part;
    for (let item of part.split(',')) {
      item = item.trim().replace(/(\d)[a-z]+/gi, '$1');
      if (!item) continue;
      const m = item.match(/^(?:(\d+):)?(\d+)(?:-(?:(\d+):)?(\d+))?$/);
      if (!m) continue;
      if (m[1]) chapter = Number(m[1]);
      if (chapter == null) { chapter = Number(m[2]); cur.items.push({ c1: chapter, v1: 1, c2: chapter, v2: 999 }); continue; } // whole chapter
      const c1 = chapter, v1 = Number(m[2]);
      const c2 = m[3] ? Number(m[3]) : c1, v2 = m[4] ? Number(m[4]) : v1;
      cur.items.push({ c1, v1, c2, v2 });
      chapter = c2;
    }
  }
  return out.filter((p) => p.items.length);
}

/** Map a lectionary (Hebrew/NAB-numbered) verse to the World English Bible location. */
function toWeb(book, c, v) {
  // Catholic Daniel (Greek parts included): 3:1-97 as numbered, 3:98-100 = 4:1-3, chapters 13-14 as numbered.
  if (book === 'DAN' && c === 3) return v <= 97 ? { book, c, v } : { book, c: 4, v: v - 97 };
  if (book === 'DAN' && c >= 13) return { book, c, v };
  if (PROTO_OT.has(book)) {
    const m = heb2web()[book]?.[`${c}:${v}`];
    if (m) { const [mc, mv] = m.split(':').map(Number); return { book, c: mc, v: mv }; }
  }
  return { book, c, v };
}

function versesBetween(id, book, c1, v1, c2, v2) {
  const b = bible(id)[book];
  if (!b) return [];
  const out = [];
  for (let c = c1; c <= c2; c++) {
    const ch = b[String(c)];
    if (!ch) continue;
    const nums = Object.keys(ch).map(Number).sort((x, y) => x - y);
    for (const v of nums) {
      if ((c === c1 && v < v1) || (c === c2 && v > v2)) continue;
      out.push({ book, c, v, text: ch[String(v)] });
    }
  }
  return out;
}

/**
 * Text of a lectionary reference in the chosen translation.
 * Returns [{ ref, book, translation, verses:[{c,v,text}] }] (one entry per book in the reference).
 */
export function passage(ref, id = 'web') {
  // Esther's Greek additions use letter chapters (NAB "C:12" = Vulgate 14:1). Only the Douay-Rheims has them in order.
  const est = String(ref).match(/^\s*(?:cf\.\s*)?Esther\s+C:(.+)$/i);
  if (est) {
    const verses = [];
    for (const item of est[1].split(',')) {
      const m = item.trim().replace(/(\d)[a-z]+/gi, '$1').match(/^(\d+)(?:-(\d+))?$/);
      if (m) verses.push(...versesBetween('dra', 'EST', 14, Number(m[1]) - 11, 14, Number(m[2] || m[1]) - 11));
    }
    return [{ ref: `Esther C:${est[1].trim()}`, book: 'EST', translation: 'dra', verses }];
  }
  const parsed = parseRef(ref);
  const result = [];
  for (const p of parsed) {
    // Esther's Greek additions (e.g. "Esther C:12") use letter chapters; only the Douay-Rheims (Vulgate ch. 14) has them in order.
    const seen = new Set(), verses = [];
    for (const it of p.items) {
      let list;
      if (id === 'web') {
        const a = toWeb(p.book, it.c1, it.v1), b = toWeb(p.book, it.c2, it.v2 === 999 ? 999 : it.v2);
        if (it.v2 === 999) list = versesBetween('web', a.book, a.c, 1, a.c, 999);
        else if (a.book === b.book) list = versesBetween('web', a.book, a.c, a.v, b.c, b.v);
        else list = [...versesBetween('web', a.book, a.c, a.v, a.c, 999), ...versesBetween('web', b.book, b.c, 1, b.c, b.v)];
        // The WEB prints the closing doxology of Romans (16:25-27) at 14:24-26.
        if (!list.length && p.book === 'ROM' && it.c1 === 16 && it.v1 >= 25) list = versesBetween('web', 'ROM', 14, it.v1 - 1, 14, it.v2 - 1);
      } else list = versesBetween(id, p.book, it.c1, it.v1, it.c2, it.v2);
      for (const x of list) { const k = `${x.book}${x.c}:${x.v}`; if (!seen.has(k)) { seen.add(k); verses.push(x); } }
    }
    result.push({ ref: `${BOOK[p.book]?.name === 'Psalms' ? 'Psalm' : BOOK[p.book]?.name} ${p.label}`, book: p.book, translation: id, verses });
  }
  return result;
}

/** Simple full-text search (all words must appear). */
export function search(q, id = 'web', limit = 60) {
  const words = String(q || '').toLowerCase().split(/\s+/).filter((w) => w.length > 1).slice(0, 6);
  if (!words.length) return [];
  const out = [];
  const b = bible(id);
  for (const bk of BOOKS) {
    const book = b[bk.code];
    if (!book) continue;
    for (const c of Object.keys(book).map(Number).sort((x, y) => x - y)) {
      for (const [v, text] of Object.entries(book[c])) {
        const t = text.toLowerCase();
        if (words.every((w) => t.includes(w))) { out.push({ book: bk.code, name: bk.name, c, v: Number(v), text }); if (out.length >= limit) return out; }
      }
    }
  }
  return out;
}
