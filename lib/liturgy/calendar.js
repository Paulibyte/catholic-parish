// Liturgical calendar engine (General Roman Calendar + national options + proper celebrations).
// Data: data/liturgy/calendar.json (derived from the Liturgical Calendar API, Apache-2.0).
//
// calendarForYear(year, opts) -> Map('YYYY-MM-DD' -> day)
// day = { date, season, week, celebration: {key,name,rank,grade,color,type}, others: [...], readingsKey, cycle, weekdayCycle }
//
// Ranks follow the Table of Liturgical Days (Universal Norms 59): lower number = higher precedence.
import fs from 'node:fs';
import path from 'node:path';

const DATA = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data/liturgy/calendar.json'), 'utf8'));
const TEMP = Object.fromEntries(DATA.temporale.map((e) => [e.event_key, e]));

export const DEFAULT_OPTIONS = {
  epiphanyOnSunday: true,        // Nigeria: Sunday between 2 and 8 January
  ascensionOnSunday: false,      // Nigeria: Thursday
  corpusChristiOnSunday: true,   // Nigeria: Sunday after Trinity
  proper: [],                    // national/diocesan celebrations: {key,name,month,day,grade,color}
};

const DAY = 86400000;
const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const ORD = (n) => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');
const utc = (y, m, d) => Date.UTC(y, m - 1, d);
export const iso = (t) => new Date(t).toISOString().slice(0, 10);
const dow = (t) => new Date(t).getUTCDay();
const nextDow = (t, d) => t + ((d - dow(t) + 7) % 7 || 7) * DAY;   // strictly after t
const onOrAfterDow = (t, d) => t + ((d - dow(t) + 7) % 7) * DAY;

export function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return utc(y, month, day);
}

const advent1 = (y) => { // First Sunday of Advent in civil year y
  const xmas = utc(y, 12, 25);
  const adv4 = xmas - (dow(xmas) || 7) * DAY;
  return adv4 - 21 * DAY;
};

/** Sunday cycle (A/B/C) and weekday cycle (I/II) of the liturgical year that ENDS in civil year L. */
export const sundayCycle = (L) => ['C', 'A', 'B'][L % 3];
export const weekdayCycle = (L) => (L % 2 ? 'I' : 'II');

const TRIDUUM = new Set(['HolyThurs', 'GoodFri', 'EasterVigil', 'Easter']);
function rankTemporale(key, grade) {
  if (TRIDUUM.has(key)) return 1;
  if (grade === 7 && !['Trinity', 'CorpusChristi'].includes(key)) return 2;
  if (grade >= 6 || key === 'Trinity' || key === 'CorpusChristi') return 3;
  if (['HolyFamily', 'BaptismLord'].includes(key)) return 5;
  if (grade === 5) return 6; // Sundays of Ordinary Time and Christmas Time
  if (grade === 3) return 10;
  return 13;
}
function rankSanctorale(grade, proper) {
  if (grade >= 6) return proper ? 4 : 3;
  if (grade === 5) return 5;
  if (grade === 4) return proper ? 8 : 7;
  if (grade === 3) return proper ? 11 : 10;
  return 12;
}
const COLORS = { purple: 'violet', white: 'white', red: 'red', green: 'green', pink: 'rose', rose: 'rose', gold: 'white', black: 'violet' };
const col = (c) => COLORS[(Array.isArray(c) ? c[0] : c) || 'green'] || 'green';

/** Seasonal (temporale) skeleton of the liturgical year ending in civil year L (Advent L-1 .. Saturday before Advent L). */
function temporaleYear(L, o) {
  const days = new Map();
  const set = (t, info) => days.set(t, { ...info, t });
  const ev = (key, extra = {}) => {
    const e = TEMP[key];
    return { key, name: e?.name || key, grade: e?.grade ?? 0, color: col(e?.color), type: 'temporale', rank: rankTemporale(key, e?.grade ?? 0), readingsKey: key, ...extra };
  };
  const wk = (key, name, season, color, rank = 13) => ({ key, name, grade: 0, color, type: 'weekday', rank, readingsKey: key, season });

  const a1 = advent1(L - 1), a1next = advent1(L);
  const xmas = utc(L - 1, 12, 25);
  const E = easter(L);
  const ash = E - 46 * DAY, pent = E + 49 * DAY;

  // Advent
  for (let t = a1; t < xmas; t += DAY) {
    const w = Math.floor((t - a1) / (7 * DAY)) + 1, d = dow(t), dt = new Date(t);
    if (d === 0) { set(t, { ...ev(`Advent${w}`), season: 'Advent', week: w }); continue; }
    if (dt.getUTCDate() >= 17) {
      set(t, { ...wk(`AdventWeekdayDec${dt.getUTCDate()}`, `${dt.getUTCDate()} December (Advent weekday)`, 'Advent', 'violet', 9), week: w });
    } else set(t, { ...wk(`AdventWeekday${w}${DOW[d]}`, `${DOW[d]} of the ${ORD(w)} Week of Advent`, 'Advent', 'violet'), week: w });
  }
  // Christmas Time
  const holyFamily = [26, 27, 28, 29, 30, 31].map((d) => utc(L - 1, 12, d)).find((t) => dow(t) === 0) ?? utc(L - 1, 12, 30);
  const jan1 = utc(L, 1, 1);
  const epiphany = o.epiphanyOnSunday ? onOrAfterDow(utc(L, 1, 2), 0) : utc(L, 1, 6);
  let baptism = nextDow(epiphany, 0);
  if (o.epiphanyOnSunday && [7, 8].includes(new Date(epiphany).getUTCDate())) baptism = epiphany + DAY;
  set(xmas, { ...ev('Christmas'), season: 'Christmas' });
  for (let t = xmas + DAY; t < jan1; t += DAY) {
    const d = new Date(t).getUTCDate();
    if (t === holyFamily) set(t, { ...ev('HolyFamily'), season: 'Christmas' });
    else if (d >= 29) set(t, { ...wk(`ChristmasWeekdayDec${d}`, `${ORD(d - 24)} Day in the Octave of Christmas`, 'Christmas', 'white', 9) });
    else set(t, { ...wk(`ChristmasOctave${d}`, `${ORD(d - 24)} Day in the Octave of Christmas`, 'Christmas', 'white', 9), readingsKey: null });
  }
  set(jan1, { ...ev('MaryMotherOfGod'), season: 'Christmas' });
  for (let t = jan1 + DAY; t < baptism; t += DAY) {
    const d = new Date(t).getUTCDate();
    if (t === epiphany) set(t, { ...ev('Epiphany'), season: 'Christmas' });
    else if (dow(t) === 0) set(t, { ...ev('Christmas2'), season: 'Christmas' });
    else if (t < epiphany) set(t, { ...wk(`ChristmasWeekdayJan${d}`, `${DOW[dow(t)]}, ${d} January (Christmas Time)`, 'Christmas', 'white') });
    else {
      const key = o.epiphanyOnSunday ? `DayAfterEpiphany${DOW[dow(t)]}` : `DayAfterEpiphanyJan${d}`;
      set(t, { ...wk(key, `${DOW[dow(t)]} after Epiphany`, 'Christmas', 'white') });
    }
  }
  set(baptism, { ...ev('BaptismLord'), season: 'Christmas' });

  // Ordinary Time I (after Baptism until Tuesday before Ash Wednesday)
  const ot1start = baptism + DAY;
  for (let t = ot1start; t < ash; t += DAY) {
    const w = Math.floor((t - (dow(baptism) === 0 ? baptism : baptism - DAY)) / (7 * DAY)) + 1;
    if (dow(t) === 0) set(t, { ...ev(`OrdSunday${w}`), season: 'Ordinary Time', week: w });
    else set(t, { ...wk(`OrdWeekday${w}${DOW[dow(t)]}`, `${DOW[dow(t)]} of the ${ORD(w)} Week in Ordinary Time`, 'Ordinary Time', 'green'), week: w });
  }
  // Lent and Holy Week
  set(ash, { ...ev('AshWednesday'), season: 'Lent' });
  ['Thursday', 'Friday', 'Saturday'].forEach((n, i) => set(ash + (i + 1) * DAY, { ...wk(`${n}AfterAshWednesday`, `${n} after Ash Wednesday`, 'Lent', 'violet', 9) }));
  for (let w = 1; w <= 5; w++) {
    const sun = E - (49 - 7 * w) * DAY;
    set(sun, { ...ev(`Lent${w}`), season: 'Lent', week: w });
    for (let d = 1; d <= 6; d++) set(sun + d * DAY, { ...wk(`LentWeekday${w}${DOW[d]}`, `${DOW[d]} of the ${ORD(w)} Week of Lent`, 'Lent', 'violet', 9), week: w });
  }
  set(E - 7 * DAY, { ...ev('PalmSun'), season: 'Holy Week' });
  ['MonHolyWeek', 'TueHolyWeek', 'WedHolyWeek'].forEach((k, i) => set(E - (6 - i) * DAY, { ...ev(k), season: 'Holy Week' }));
  set(E - 3 * DAY, { ...ev('HolyThurs'), season: 'Easter Triduum', alsoReadings: 'HolyThursChrism' });
  set(E - 2 * DAY, { ...ev('GoodFri'), season: 'Easter Triduum' });
  set(E - 1 * DAY, { ...ev('EasterVigil', { name: 'Holy Saturday — Easter Vigil in the Holy Night' }), season: 'Easter Triduum' });
  // Easter Time
  set(E, { ...ev('Easter'), season: 'Easter' });
  ['MonOctaveEaster', 'TueOctaveEaster', 'WedOctaveEaster', 'ThuOctaveEaster', 'FriOctaveEaster', 'SatOctaveEaster'].forEach((k, i) => set(E + (i + 1) * DAY, { ...ev(k), season: 'Easter', week: 1 }));
  for (let w = 2; w <= 7; w++) {
    const sun = E + 7 * (w - 1) * DAY;
    set(sun, { ...ev(`Easter${w}`), season: 'Easter', week: w });
    for (let d = 1; d <= 6; d++) set(sun + d * DAY, { ...wk(`EasterWeekday${w}${DOW[d]}`, `${DOW[d]} of the ${ORD(w)} Week of Easter`, 'Easter', 'white'), week: w });
  }
  const ascension = o.ascensionOnSunday ? E + 42 * DAY : E + 39 * DAY;
  set(ascension, { ...ev('Ascension'), season: 'Easter' });
  set(pent, { ...ev('Pentecost'), season: 'Easter' });

  // Ordinary Time II (Monday after Pentecost .. Saturday before Advent)
  const christKing = a1next - 7 * DAY;
  const firstSun = pent + 7 * DAY;
  const firstSunNo = 34 - Math.round((christKing - firstSun) / (7 * DAY));
  for (let t = pent + DAY; t < a1next; t += DAY) {
    const w = firstSunNo - 1 + Math.floor((t - pent) / (7 * DAY));
    if (dow(t) === 0) set(t, { ...ev(`OrdSunday${w}`), season: 'Ordinary Time', week: w });
    else set(t, { ...wk(`OrdWeekday${w}${DOW[dow(t)]}`, `${DOW[dow(t)]} of the ${ORD(w)} Week in Ordinary Time`, 'Ordinary Time', 'green'), week: w });
  }
  const put = (t, key) => { const base = days.get(t); set(t, { ...ev(key), season: 'Ordinary Time', week: base?.week, weekday: base }); };
  put(firstSun, 'Trinity');
  put(o.corpusChristiOnSunday ? E + 63 * DAY : E + 60 * DAY, 'CorpusChristi');
  put(E + 68 * DAY, 'SacredHeart');
  set(christKing, { ...ev('ChristKing'), season: 'Ordinary Time', week: 34 });
  // Obligatory memorials tied to the temporale
  const imm = E + 69 * DAY, mmc = pent + DAY;
  return { days, E, pent, epiphany, baptism, a1, a1next, ash, christKing, mobileMemorials: [
    { t: imm, key: 'ImmaculateHeart', name: TEMP.ImmaculateHeart?.name || 'Immaculate Heart of the Blessed Virgin Mary', grade: 3, color: 'white' },
    ...(L >= 2018 ? [{ t: mmc, key: 'MaryMotherChurch', name: 'Blessed Virgin Mary, Mother of the Church', grade: 3, color: 'white', prevails: true }] : []),
  ] };
}

/** Saints' days for civil year y, with decrees applied. */
function sanctoraleFor(y, o) {
  const list = DATA.sanctorale.filter((s) => !s.since || y >= s.since).map((s) => ({ ...s }));
  const byKey = Object.fromEntries(list.map((s) => [s.key, s]));
  for (const d of DATA.decrees) {
    if (d.since && y < d.since) continue;
    if (d.until && y > d.until) continue;
    if (d.action === 'createNew' && d.month && d.day) list.push({ key: d.key, name: d.name || d.key, month: d.month, day: d.day, grade: d.grade, color: d.color || ['white'] });
    if (d.action === 'setProperty' && byKey[d.key]) {
      if (d.property === 'grade' && d.grade != null) byKey[d.key].grade = d.grade;
      if (d.property === 'name' && d.name) byKey[d.key].name = d.name;
    }
    if (d.action === 'makeDoctor' && byKey[d.key] && d.name) byKey[d.key].name = d.name;
  }
  for (const p of o.proper || []) list.push({ ...p, proper: true });
  return list;
}

function buildYear(L, o) {
  const T = temporaleYear(L, o);
  const out = new Map();
  for (const [t, base] of T.days) out.set(t, { t, base, cands: [] });
  const addCand = (t, c) => out.get(t)?.cands.push(c);

  // Place saints for the two civil years this liturgical year spans.
  for (const y of [L - 1, L]) {
    for (const s of sanctoraleFor(y, o)) {
      const t = utc(y, s.month, s.day);
      if (!out.has(t)) continue;
      addCand(t, { key: s.key, name: s.name, grade: s.grade, color: col(s.color), type: 'sanctorale', proper: !!s.proper, rank: rankSanctorale(s.grade, s.proper), readingsKey: s.key });
    }
  }
  for (const m of T.mobileMemorials) addCand(m.t, { ...m, type: 'sanctorale', rank: 10, readingsKey: m.key });

  // Transfers of impeded solemnities.
  const E = T.E, palm = E - 7 * DAY, easter2 = E + 7 * DAY;
  const impeded = (t, c) => {
    const b = out.get(t).base.rank;
    return b < c.rank || (b <= 4 && b === c.rank) || out.get(t).cands.some((x) => x !== c && x.rank < c.rank);
  };
  for (const [t, d] of [...out]) {
    for (const c of [...d.cands]) {
      if (c.rank > 4 || !impeded(t, c)) continue;
      d.cands.splice(d.cands.indexOf(c), 1);
      let to;
      if (c.key === 'StJoseph' && t >= palm && t <= easter2) to = palm - DAY;                          // Saturday before Palm Sunday
      else if (c.key === 'Annunciation' && t >= palm && t <= easter2) to = easter2 + DAY;                // Monday after Divine Mercy Sunday
      else if (c.key === 'NativityJohnBaptist' && out.get(t).base.key === 'SacredHeart') to = t - DAY;  // CDW 2022
      else { to = t + DAY; while (out.has(to) && (out.get(to).base.rank <= 8 || out.get(to).cands.some((x) => x.rank <= 8))) to += DAY; }
      if (out.has(to)) out.get(to).cands.push({ ...c, transferred: true });
    }
  }

  // Resolve each day.
  const res = new Map();
  for (const [t, d] of out) {
    const base = d.base;
    const cands = d.cands.slice().sort((a, b) => a.rank - b.rank || (b.prevails ? 1 : 0) - (a.prevails ? 1 : 0));
    let celebration = base, others = [];
    const top = cands[0];
    if (top) {
      if (top.rank < base.rank) {
        if (top.rank === 12) {                                // optional memorial: the weekday stays, memorial may be chosen
          others = cands.filter((c) => c.rank === 12).map((c) => ({ ...c, as: 'optional memorial' }));
        } else {
          celebration = top;
          const rest = cands.slice(1);
          if (top.rank >= 10 && top.rank <= 11) {             // obligatory memorial
            const clash = rest.filter((c) => c.rank <= 11);
            if (clash.length && !top.prevails) { celebration = base; others = [top, ...clash].map((c) => ({ ...c, as: 'optional memorial' })); }
          }
        }
      } else if (base.rank === 9) {                           // Lent, 17-24 December, Christmas octave: memorials become commemorations
        others = cands.filter((c) => c.rank >= 10).map((c) => ({ ...c, as: 'commemoration' }));
      }
    }
    const date = iso(t);
    const weekdayBase = base.weekday || base;
    res.set(date, {
      date, season: base.season, week: base.week ?? null,
      celebration: { key: celebration.key, name: celebration.name, rank: celebration.rank, grade: celebration.grade, color: celebration.color, type: celebration.type, proper: !!celebration.proper, transferred: !!celebration.transferred },
      others: others.map((c) => ({ key: c.key, name: c.name, as: c.as, color: c.color, rank: c.rank })),
      weekday: { key: weekdayBase.key, name: weekdayBase.name, readingsKey: weekdayBase.readingsKey },
      sundayCycle: sundayCycle(L), weekdayCycle: weekdayCycle(L), liturgicalYear: L,
      alsoReadings: base.alsoReadings || null,
      seasonColor: base.type === 'weekday' ? base.color : base.color,
    });
  }
  return res;
}

const cache = new Map();
/** All days of civil year y. */
export function calendarForYear(y, options = {}) {
  const o = { ...DEFAULT_OPTIONS, ...options };
  const ck = JSON.stringify([y, o]);
  if (cache.has(ck)) return cache.get(ck);
  const all = new Map();
  for (const L of [y, y + 1]) for (const [k, v] of buildYear(L, o)) if (k.startsWith(String(y))) all.set(k, v);
  if (cache.size > 20) cache.clear();
  cache.set(ck, all);
  return all;
}

export function liturgicalDay(dateStr, options = {}) {
  return calendarForYear(Number(dateStr.slice(0, 4)), options).get(dateStr) || null;
}
