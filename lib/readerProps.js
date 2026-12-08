import { getPrefs } from './prefs';
import { fileUrl } from './storage';
import { VOICES, LATIN_VOICES, ttsEnabled } from './voices';

/** Everything the client Reader needs besides the prayer itself. */
export async function readerProps(ctx) {
  return {
    prefs: await getPrefs(ctx.user.id),
    parish: { default_voice: ctx.parish.default_voice, song_url: fileUrl(ctx.parish.prayer_song_path), song_title: ctx.parish.prayer_song_title },
    ttsOn: ttsEnabled(),
    voices: VOICES,
    latinVoices: LATIN_VOICES,
  };
}
