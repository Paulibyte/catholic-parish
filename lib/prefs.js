import { one } from './db';

export const DEFAULT_PREFS = { voice: null, rate: 1, text_size: 'md', play_song: true, favourites: [], hidden: [], rosary_extras: ['opening'], reminders: [], prayer_lang: 'en', latin_voice: null, song_breaks: true, bible_translation: 'web', notify_news: true, notify_reflections: true };

export async function getPrefs(userId) {
  const row = await one('SELECT * FROM user_prefs WHERE user_id = $1', [userId]);
  return row ? { ...DEFAULT_PREFS, ...row, rate: Number(row.rate) } : { ...DEFAULT_PREFS };
}
