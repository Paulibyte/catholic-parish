// Date helpers in Nigerian time (Africa/Lagos).
import { MYSTERIES } from './content/prayers.js';

export function lagosNow(d = new Date()) {
  // Returns a Date whose UTC fields equal Lagos local time (UTC+1, no DST).
  return new Date(d.getTime() + 60 * 60 * 1000);
}

/** Western (Gregorian) Easter Sunday for a year, as UTC midnight. */
export function easterSunday(year) {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day));
}

/** Easter season: Easter Sunday to Pentecost Sunday inclusive (Regina Caeli replaces the Angelus). */
export function isEasterSeason(d = new Date()) {
  const n = lagosNow(d);
  const today = Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate());
  const easter = easterSunday(n.getUTCFullYear()).getTime();
  return today >= easter && today <= easter + 49 * 86400000;
}

export function todaysMysteryKey(d = new Date()) {
  const dow = lagosNow(d).getUTCDay();
  return Object.keys(MYSTERIES).find((k) => MYSTERIES[k].days.includes(dow));
}

export function greeting(d = new Date()) {
  const h = lagosNow(d).getUTCHours();
  return h < 12 ? 'Good morning' : h < 16 ? 'Good afternoon' : 'Good evening';
}
