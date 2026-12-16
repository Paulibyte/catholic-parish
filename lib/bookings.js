// Stage 6: Mass intentions, prayer requests and hall bookings.
import { q, one } from './db.js';
import { createNotification } from './push.js';
import { kickJobs } from './jobs.js';
import { naira } from './giving.js';

export const BOOKING_ROLES = ['admin', 'priest'];
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const SLOTS = { full: 'Full day', morning: 'Morning (8 am – 2 pm)', evening: 'Evening (3 pm – 10 pm)' };
export const EVENT_TYPES = ['Wedding reception', 'Traditional marriage', 'Burial reception', 'Child dedication / Baptism party', 'Birthday', 'Thanksgiving', 'Society meeting', 'Seminar / Conference', 'Other'];
export const INTENTION_STATUS = { unpaid: 'Not paid', awaiting: 'Awaiting confirmation', booked: 'Booked', read: 'Offered', cancelled: 'Cancelled' };
export const HALL_STATUS = { requested: 'Waiting for approval', approved: 'Approved – pay to secure', confirmed: 'Confirmed', rejected: 'Not approved', cancelled: 'Cancelled', completed: 'Done' };

const DEFAULT_SETTINGS = {
  mass_on: true, prayer_on: true, hall_on: true,
  cutoff_hours: 12,        // intentions close this many hours before the Mass
  days_ahead: 90,          // how far ahead members can book intentions
  hall_days_ahead: 365,
  hall_min_days: 7,        // hall must be requested at least this many days before
  office_note: 'You can also book at the parish office.',
};
export const bookingSettings = (parish) => ({ ...DEFAULT_SETTINGS, ...(parish?.booking_settings || {}) });

const DEFAULT_TIMES = [
  [0, '06:30', '1st Mass'], [0, '08:30', '2nd Mass'], [0, '10:30', '3rd Mass'],
  [1, '06:30', null], [2, '06:30', null], [3, '06:30', null], [4, '06:30', null], [5, '06:30', null], [6, '07:00', null],
];
const DEFAULT_TYPES = [
  ['Thanksgiving', 200000, 'Thanks to God for a favour received, a birthday, an anniversary or a safe journey.'],
  ['Repose of the soul', 100000, 'For a departed loved one.'],
  ['Special intention', 100000, 'For a need you bring before God (health, exams, travel, work…).'],
  ['Birthday', 100000, null],
  ['Wedding anniversary', 200000, null],
];
export async function ensureBookingDefaults(parishId) {
  const t = await one('SELECT (SELECT COUNT(*) FROM mass_times WHERE parish_id = $1)::int AS times, (SELECT COUNT(*) FROM intention_types WHERE parish_id = $1)::int AS types', [parishId]);
  if (!t.times) for (const [w, time, label] of DEFAULT_TIMES) await q('INSERT INTO mass_times (parish_id, weekday, time, label) VALUES ($1,$2,$3,$4)', [parishId, w, time, label]);
  if (!t.types) for (const [i, [name, kobo, d]] of DEFAULT_TYPES.entries()) await q('INSERT INTO intention_types (parish_id, name, stipend_kobo, description, sort_order) VALUES ($1,$2,$3,$4,$5)', [parishId, name, kobo, d, (i + 1) * 10]);
}

// ---- time helpers (all in Nigerian time, UTC+1, no daylight saving) ----
const LAGOS_MS = 3600e3;
export const lagosToday = () => new Date(Date.now() + LAGOS_MS).toISOString().slice(0, 10);
export const addDays = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86400e3).toISOString().slice(0, 10);
export const weekdayOf = (iso) => new Date(`${iso}T00:00:00Z`).getUTCDay();
export const massStart = (iso, time) => Date.parse(`${iso}T${time}:00+01:00`);
export const prettyDate = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
export function prettyTime(t) {
  const [h, m] = t.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}

/** Masses on a date that are still open for intentions, with places left. */
export async function massesOn(parish, date) {
  const s = bookingSettings(parish);
  const times = await q('SELECT * FROM mass_times WHERE parish_id = $1 AND weekday = $2 AND active ORDER BY time', [parish.id, weekdayOf(date)]);
  const counts = await q(`SELECT mass_time, COUNT(*)::int AS n FROM mass_intentions
    WHERE parish_id = $1 AND mass_date = $2 AND (status IN ('awaiting','booked','read') OR (status = 'unpaid' AND created_at > now() - interval '30 minutes'))
    GROUP BY 1`, [parish.id, date]);
  return times.map((t) => {
    const taken = counts.find((c) => c.mass_time === t.time)?.n || 0;
    const left = t.max_intentions ? Math.max(0, t.max_intentions - taken) : null;
    const closed = massStart(date, t.time) - s.cutoff_hours * 3600e3 < Date.now();
    return { id: t.id, time: t.time, label: t.label, left, closed, full: left === 0 };
  });
}

/** Is the hall free for this date and slot? Returns the reason if not. */
export async function hallClash(hallId, date, slot, exceptId = 0) {
  const h = await one('SELECT parish_id FROM halls WHERE id = $1', [hallId]);
  const block = await one('SELECT reason FROM hall_blocks WHERE parish_id = $1 AND day = $2 AND (hall_id IS NULL OR hall_id = $3) LIMIT 1', [h.parish_id, date, hallId]);
  if (block) return `The hall is not available that day${block.reason ? ` (${block.reason})` : ''}.`;
  const other = await one(`SELECT slot FROM hall_bookings WHERE hall_id = $1 AND event_date = $2 AND id <> $3
    AND status IN ('requested','approved','confirmed') AND (slot = 'full' OR $4 = 'full' OR slot = $4) LIMIT 1`, [hallId, date, exceptId, slot]);
  if (other) return other.slot === 'full' ? 'The hall is already booked for that whole day.' : `The ${other.slot} is already booked that day.`;
  return null;
}

/** Days in a month with their hall usage, for the availability calendar. */
export async function hallMonth(hallId, ym) {
  const from = `${ym}-01`, to = addDays(`${ym}-01`, 40).slice(0, 7) + '-01';
  const h = await one('SELECT parish_id FROM halls WHERE id = $1', [hallId]);
  const bookings = await q(`SELECT event_date::text AS d, slot FROM hall_bookings WHERE hall_id = $1 AND event_date >= $2 AND event_date < $3 AND status IN ('requested','approved','confirmed')`, [hallId, from, to]);
  const blocks = await q(`SELECT day::text AS d FROM hall_blocks WHERE parish_id = $1 AND (hall_id IS NULL OR hall_id = $2) AND day >= $3 AND day < $4`, [h.parish_id, hallId, from, to]);
  const map = {};
  for (const b of bookings) (map[b.d] ||= new Set()).add(b.slot);
  const out = {};
  for (const [d, set] of Object.entries(map)) out[d] = set.has('full') || (set.has('morning') && set.has('evening')) ? 'booked' : set.has('morning') ? 'morning' : 'evening';
  for (const b of blocks) out[b.d] = 'blocked';
  return out; // { '2026-12-20': 'booked' | 'morning' | 'evening' | 'blocked' }  morning/evening = that half is taken
}

export const hallPaid = async (bookingId) => Number((await one(`SELECT COALESCE(SUM(amount_kobo), 0)::bigint AS s FROM gifts WHERE purpose = 'hall' AND purpose_id = $1 AND status = 'paid'`, [bookingId])).s);

export async function notifyUser(parishId, userId, title, body, url, ref) {
  if (!userId) return;
  await createNotification({ parishId, userId, topic: 'general', title, body, url, ref }).then(() => kickJobs()).catch(() => {});
}
/** Tell the parish priests/admins about something that needs them (e.g. a new hall request). */
export async function notifyStaff(parishId, title, body, url, ref) {
  const staff = await q(`SELECT user_id FROM memberships WHERE parish_id = $1 AND status = 'active' AND role IN ('admin','priest')`, [parishId]);
  for (const s of staff) await createNotification({ parishId, userId: s.user_id, topic: 'general', title, body, url, ref: `${ref}:${s.user_id}` }).catch(() => {});
  kickJobs();
}

/** Called when a booking payment is received (from markPaid). */
export async function afterBookingPaid(gift) {
  if (gift.purpose === 'intention') {
    const m = await one(`UPDATE mass_intentions SET status = 'booked' WHERE id = $1 AND status IN ('unpaid','awaiting') RETURNING id, parish_id, user_id, type_name, intention, mass_time, mass_date::text AS mass_date`, [gift.purpose_id]);
    if (m) await notifyUser(m.parish_id, m.user_id, 'Mass intention booked',
      `${m.type_name}: ${m.intention.slice(0, 80)} — ${prettyDate(m.mass_date)}, ${prettyTime(m.mass_time)} Mass.`, '/app/book/mine', `int-booked:${m.id}`);
  }
  if (gift.purpose === 'hall') {
    const b = await one('SELECT * FROM hall_bookings WHERE id = $1', [gift.purpose_id]);
    if (b && b.status === 'approved' && (await hallPaid(b.id)) >= Number(b.deposit_kobo || b.price_kobo || 0)) {
      await q(`UPDATE hall_bookings SET status = 'confirmed' WHERE id = $1`, [b.id]);
      await notifyUser(b.parish_id, b.user_id, 'Hall booking confirmed', `Your date is secured. Thank you.`, '/app/book/mine', `hall-confirmed:${b.id}`);
    }
  }
}
export async function afterBookingRejected(gift) {
  if (gift.purpose === 'intention') await q(`UPDATE mass_intentions SET status = 'unpaid' WHERE id = $1 AND status = 'awaiting'`, [gift.purpose_id]);
}

export { naira };
