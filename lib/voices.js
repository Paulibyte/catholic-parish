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
export const VOICE_IDS = new Set(VOICES.map((v) => v.id));
export const ttsEnabled = () => Boolean(process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION);
