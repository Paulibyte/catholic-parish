// Natural (neural) voices offered in listening mode. Azure Speech voice names.
export const VOICES = [
  { id: 'en-NG-EzinneNeural', label: 'Ezinne', desc: 'Nigerian English, female' },
  { id: 'en-NG-AbeoNeural', label: 'Abeo', desc: 'Nigerian English, male' },
  { id: 'en-IE-ConnorNeural', label: 'Connor', desc: 'Irish English, male' },
  { id: 'en-IE-EmilyNeural', label: 'Emily', desc: 'Irish English, female' },
  { id: 'en-GB-RyanNeural', label: 'Ryan', desc: 'British English, male' },
  { id: 'en-GB-SoniaNeural', label: 'Sonia', desc: 'British English, female' },
  { id: 'en-US-AndrewNeural', label: 'Andrew', desc: 'American English, male' },
  { id: 'en-US-AvaNeural', label: 'Ava', desc: 'American English, female' },
];
// No neural voice speaks Latin; Italian voices give the traditional ecclesiastical (Church Latin) pronunciation.
export const LATIN_VOICES = [
  { id: 'it-IT-DiegoNeural', label: 'Diego', desc: 'Church Latin, male' },
  { id: 'it-IT-ElsaNeural', label: 'Elsa', desc: 'Church Latin, female' },
  { id: 'it-IT-GiuseppeNeural', label: 'Giuseppe', desc: 'Church Latin, male (deep)' },
];
export const VOICE_IDS = new Set([...VOICES, ...LATIN_VOICES].map((v) => v.id));
export const LATIN_VOICE_IDS = new Set(LATIN_VOICES.map((v) => v.id));
export const ttsEnabled = () => Boolean(process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION);
