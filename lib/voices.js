// Natural (neural) voices for listening mode: Azure Speech voice names.
// The Parish Admin picks up to 7 of these for the parish (in order; one is the default), and members choose among them.
// Chosen for calm, clear, reverent reading suitable for the Rosary and long prayers.
export const CATALOGUE = [
  // Africa
  { id: 'en-NG-EzinneNeural', label: 'Ezinne', accent: 'Nigerian', gender: 'female', desc: 'Warm and clear' },
  { id: 'en-NG-AbeoNeural', label: 'Abeo', accent: 'Nigerian', gender: 'male', desc: 'Steady and measured' },
  { id: 'en-KE-AsiliaNeural', label: 'Asilia', accent: 'Kenyan', gender: 'female', desc: 'Soft and gentle' },
  { id: 'en-KE-ChilembaNeural', label: 'Chilemba', accent: 'Kenyan', gender: 'male', desc: 'Calm and even' },
  { id: 'en-TZ-ImaniNeural', label: 'Imani', accent: 'Tanzanian', gender: 'female', desc: 'Gentle' },
  { id: 'en-TZ-ElimuNeural', label: 'Elimu', accent: 'Tanzanian', gender: 'male', desc: 'Even and unhurried' },
  { id: 'en-ZA-LukeNeural', label: 'Luke', accent: 'South African', gender: 'male', desc: 'Clear' },
  // Ireland & Britain
  { id: 'en-IE-EmilyNeural', label: 'Emily', accent: 'Irish', gender: 'female', desc: 'Gentle, prayerful' },
  { id: 'en-IE-ConnorNeural', label: 'Connor', accent: 'Irish', gender: 'male', desc: 'Warm' },
  { id: 'en-GB-OllieMultilingualNeural', label: 'Ollie', accent: 'British', gender: 'male', desc: 'Very natural, calm' },
  { id: 'en-GB-AdaMultilingualNeural', label: 'Ada', accent: 'British', gender: 'female', desc: 'Very natural, soft' },
  { id: 'en-GB-SoniaNeural', label: 'Sonia', accent: 'British', gender: 'female', desc: 'Clear' },
  { id: 'en-GB-RyanNeural', label: 'Ryan', accent: 'British', gender: 'male', desc: 'Clear' },
  { id: 'en-GB-LibbyNeural', label: 'Libby', accent: 'British', gender: 'female', desc: 'Bright' },
  { id: 'en-GB-ThomasNeural', label: 'Thomas', accent: 'British', gender: 'male', desc: 'Deep and steady' },
  // America
  { id: 'en-US-AvaMultilingualNeural', label: 'Ava', accent: 'American', gender: 'female', desc: 'Very natural, warm' },
  { id: 'en-US-AndrewMultilingualNeural', label: 'Andrew', accent: 'American', gender: 'male', desc: 'Very natural, warm' },
  { id: 'en-US-EmmaMultilingualNeural', label: 'Emma', accent: 'American', gender: 'female', desc: 'Very natural, friendly' },
  { id: 'en-US-DavisNeural', label: 'Davis', accent: 'American', gender: 'male', desc: 'Deep and calm' },
  { id: 'en-US-JennyNeural', label: 'Jenny', accent: 'American', gender: 'female', desc: 'Clear' },
  // earlier versions of the app offered these; kept so existing choices keep working
  { id: 'en-US-AndrewNeural', label: 'Andrew (classic)', accent: 'American', gender: 'male', desc: 'Clear' },
  { id: 'en-US-AvaNeural', label: 'Ava (classic)', accent: 'American', gender: 'female', desc: 'Clear' },
].map((v) => ({ ...v, full: `${v.label} \u2013 ${v.accent} ${v.gender}, ${v.desc.toLowerCase()}` }));

export const MAX_PARISH_VOICES = 7;
// Used until the Parish Admin chooses: a balanced set, Nigerian voices first.
export const DEFAULT_PARISH_VOICES = ['en-NG-EzinneNeural', 'en-NG-AbeoNeural', 'en-US-AvaMultilingualNeural', 'en-US-AndrewMultilingualNeural', 'en-IE-EmilyNeural', 'en-GB-OllieMultilingualNeural', 'en-KE-AsiliaNeural'];

const BY_ID = new Map(CATALOGUE.map((v) => [v.id, v]));
export const voiceInfo = (id) => BY_ID.get(id) || null;

/** The parish's voices (up to 7, in the admin's order) and its default voice. */
export function parishVoices(parish) {
  const chosen = (parish?.voices?.length ? parish.voices : DEFAULT_PARISH_VOICES).filter((id) => BY_ID.has(id)).slice(0, MAX_PARISH_VOICES);
  const list = (chosen.length ? chosen : DEFAULT_PARISH_VOICES).map((id) => BY_ID.get(id));
  const def = list.some((v) => v.id === parish?.default_voice) ? parish.default_voice : list[0].id;
  return { voices: list, defaultVoice: def };
}
/** What a member hears: their own choice if the parish still offers it, else the parish default. */
export function memberVoice(pref, parish) {
  const { voices, defaultVoice } = parishVoices(parish);
  return pref === 'device' || voices.some((v) => v.id === pref) ? pref : defaultVoice;
}

// Kept for older imports: everything selectable.
export const VOICES = CATALOGUE;

// No neural voice speaks Latin; Italian voices give the traditional ecclesiastical (Church Latin) pronunciation.
export const LATIN_VOICES = [
  { id: 'it-IT-DiegoNeural', label: 'Diego', desc: 'Church Latin, male' },
  { id: 'it-IT-ElsaNeural', label: 'Elsa', desc: 'Church Latin, female' },
  { id: 'it-IT-GiuseppeNeural', label: 'Giuseppe', desc: 'Church Latin, male (deep)' },
];
export const VOICE_IDS = new Set([...CATALOGUE, ...LATIN_VOICES].map((v) => v.id));
export const LATIN_VOICE_IDS = new Set(LATIN_VOICES.map((v) => v.id));
export const ttsEnabled = () => Boolean(process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION);
