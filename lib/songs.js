import { getSetting } from './settings';
import { fileUrl } from './storage';

// The three hymn slots. A parish's own upload wins; otherwise the diocese default set by the platform owner.
export const SLOTS = {
  before: { label: 'Before prayers', col: 'prayer_song' },
  between: { label: 'Between decades', col: 'prayer_between' },
  after: { label: 'After prayers', col: 'prayer_after' },
};

export async function parishSongs(parish) {
  const d = await getSetting('songs');
  const out = {};
  for (const [slot, { col }] of Object.entries(SLOTS)) {
    const own = parish?.[`${col}_path`];
    const path = own || d[slot]?.path || null;
    out[slot] = path ? { url: fileUrl(path), title: (own ? parish[`${col}_title`] : d[slot]?.title) || 'Hymn', source: own ? 'parish' : 'diocese' } : null;
  }
  return out;
}
