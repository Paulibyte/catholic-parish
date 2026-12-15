import { getPrefs } from './prefs';
import { fileUrl } from './storage';
import { VOICES, LATIN_VOICES, ttsEnabled } from './voices';
import { parishSongs } from './songs';

/** Everything the client Reader needs besides the prayer itself. */
export async function readerProps(ctx) {
  return {
    prefs: await getPrefs(ctx.user.id),
    parish: { default_voice: ctx.parish.default_voice },
    songs: await parishSongs(ctx.parish),
    ttsOn: ttsEnabled(),
    voices: VOICES,
    latinVoices: LATIN_VOICES,
  };
}
