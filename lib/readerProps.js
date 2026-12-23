import { getPrefs } from './prefs';
import { fileUrl } from './storage';
import { LATIN_VOICES, ttsEnabled, parishVoices, memberVoice } from './voices';
import { parishSongs } from './songs';

/** Everything the client Reader needs besides the prayer itself. */
export async function readerProps(ctx) {
  const prefs = await getPrefs(ctx.user.id);
  const { voices, defaultVoice } = parishVoices(ctx.parish);
  // A voice the parish no longer offers falls back to the parish default.
  if (prefs.voice) prefs.voice = memberVoice(prefs.voice, ctx.parish);
  return {
    prefs,
    parish: { default_voice: defaultVoice },
    songs: await parishSongs(ctx.parish),
    ttsOn: ttsEnabled(),
    voices: voices.map(({ id, label, accent, gender, desc }) => ({ id, label, desc: `${accent} ${gender}` })),
    latinVoices: LATIN_VOICES,
  };
}
