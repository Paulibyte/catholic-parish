// Shared helpers for pages: the liturgical day for a date in Nigerian time, colours and labels.
import { calendarForYear } from './calendar.js';
import { NIGERIA_OPTIONS } from './nigeria.js';
import { lagosNow } from '../liturgy.js';

export const todayISO = () => lagosNow().toISOString().slice(0, 10);
export const validDate = (s) => (/^\d{4}-\d{2}-\d{2}$/.test(s || '') && !Number.isNaN(Date.parse(s)) ? s : todayISO());
export const dayFor = (date) => calendarForYear(Number(date.slice(0, 4)), NIGERIA_OPTIONS).get(date);
export const monthDays = (y, m) => [...calendarForYear(y, NIGERIA_OPTIONS).values()].filter((d) => d.date.startsWith(`${y}-${String(m).padStart(2, '0')}`));

export const COLOR_HEX = { violet: '#6a3d9a', white: '#e9e3d3', red: '#b3261e', green: '#2e7d32', rose: '#d982a8' };
export const COLOR_LABEL = { violet: 'Violet', white: 'White', red: 'Red', green: 'Green', rose: 'Rose' };
export const RANK_LABEL = (c) => (c.rank <= 4 ? 'Solemnity' : c.rank <= 8 ? (c.type === 'temporale' && c.rank === 6 ? 'Sunday' : 'Feast') : c.rank <= 11 ? 'Memorial' : c.rank === 12 ? 'Optional memorial' : '');
export function dayColor(day) {
  const k = day.celebration.key;
  if (k === 'Advent3' || k === 'Lent4') return 'rose';
  return day.celebration.color || 'green';
}
export const prettyDate = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const addDays = (iso, n) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
