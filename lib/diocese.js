import { q } from './db';
import { getSetting } from './settings';
import { fileUrl } from './storage';

export async function dioceseProfile() {
  const [d, leaders] = await Promise.all([
    getSetting('diocese'),
    q('SELECT * FROM diocese_leaders WHERE is_active ORDER BY sort_order, id'),
  ]);
  return { ...d, logo_url: fileUrl(d.logo_path), leaders: leaders.map((l) => ({ ...l, photo_url: fileUrl(l.photo_path) })) };
}

export const initials = (name) => name.replace(/^(Most|Rt\.?|Very|Rev\.?|Revd\.?|Msgr\.?|Fr\.?|Dr\.?|Prof\.?|Archbishop|Bishop|\s)+/gi, ' ').trim().charAt(0) || '✝';
