// Natural-voice audio for a passage of prayer text.
// Audio is generated once per (voice, speed, text) and cached on disk, so a Hail Mary
// heard by thousands of parishioners is only paid for once.
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { getCurrent, jsonError } from '@/lib/auth';
import { STORAGE_ROOT } from '@/lib/storage';
import { VOICE_IDS, ttsEnabled } from '@/lib/voices';
import { hit, tooMany } from '@/lib/ratelimit';

export const dynamic = 'force-dynamic';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

export async function GET(req) {
  if (!ttsEnabled()) return jsonError('Natural voices are not configured on this server.', 501);
  const ctx = await getCurrent();
  if (!ctx) return jsonError('Please sign in.', 401);

  const sp = new URL(req.url).searchParams;
  const text = (sp.get('t') || '').trim().slice(0, 2500);
  const voice = VOICE_IDS.has(sp.get('v')) ? sp.get('v') : 'en-NG-EzinneNeural';
  const rate = Math.min(1.5, Math.max(0.6, Number(sp.get('r')) || 1));
  if (!text) return jsonError('No text.');

  const hash = crypto.createHash('sha1').update(`${voice}|${rate.toFixed(2)}|${text}`).digest('hex');
  const file = path.join(STORAGE_ROOT, 'tts', hash.slice(0, 2), `${hash}.mp3`);
  let audio;
  try {
    audio = await fs.readFile(file);
  } catch {
    // Only new (uncached) audio costs money: cap it per person and for the whole server.
    const mine = await hit(`tts:${ctx.user.id}`, 150, 3600);
    if (!mine.ok) return tooMany(mine.retryAfter, 'Too many new voice requests');
    const all = await hit('tts:server', 3000, 86400);
    if (!all.ok) return jsonError('Natural voices are resting for today. Your phone voice will be used.', 503);
    const lang = voice.split('-').slice(0, 2).join('-');
    const pct = Math.round((rate - 1) * 100);
    const ssml = `<speak version="1.0" xml:lang="${lang}"><voice name="${voice}"><prosody rate="${pct >= 0 ? '+' : ''}${pct}%">${esc(text)}</prosody></voice></speak>`;
    const r = await fetch(`https://${process.env.AZURE_SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': process.env.AZURE_SPEECH_KEY,
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
        'User-Agent': 'parish-connect',
      },
      body: ssml,
    });
    if (!r.ok) return jsonError(`Voice service error (${r.status}).`, 502);
    audio = Buffer.from(await r.arrayBuffer());
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, audio);
  }
  return new Response(audio, {
    headers: { 'Content-Type': 'audio/mpeg', 'Content-Length': String(audio.length), 'Cache-Control': 'private, max-age=31536000, immutable' },
  });
}
