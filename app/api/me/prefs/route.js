import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { getCurrent, jsonError } from '@/lib/auth';
import { getPrefs } from '@/lib/prefs';
import { VOICE_IDS, LATIN_VOICE_IDS } from '@/lib/voices';

export const dynamic = 'force-dynamic';

export async function GET() {
  const ctx = await getCurrent();
  if (!ctx) return jsonError('Please sign in.', 401);
  return NextResponse.json(await getPrefs(ctx.user.id));
}

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

// Partial update: send only the fields you want to change.
export async function PUT(req) {
  const ctx = await getCurrent();
  if (!ctx) return jsonError('Please sign in.', 401);
  const body = await req.json().catch(() => ({}));
  const cur = await getPrefs(ctx.user.id);
  const next = { ...cur };

  if ('voice' in body) next.voice = body.voice === 'device' || VOICE_IDS.has(body.voice) ? body.voice : null;
  if ('prayer_lang' in body) next.prayer_lang = ['en', 'la', 'both'].includes(body.prayer_lang) ? body.prayer_lang : 'en';
  if ('latin_voice' in body) next.latin_voice = body.latin_voice === 'device' || LATIN_VOICE_IDS.has(body.latin_voice) ? body.latin_voice : null;
  if ('rate' in body) next.rate = Math.min(1.5, Math.max(0.6, Number(body.rate) || 1));
  if ('text_size' in body) next.text_size = ['sm', 'md', 'lg', 'xl'].includes(body.text_size) ? body.text_size : 'md';
  if ('play_song' in body) next.play_song = Boolean(body.play_song);
  if ('song_breaks' in body) next.song_breaks = Boolean(body.song_breaks);
  if ('notify_news' in body) next.notify_news = Boolean(body.notify_news);
  if ('notify_reflections' in body) next.notify_reflections = Boolean(body.notify_reflections);
  if ('bible_translation' in body) next.bible_translation = ['web', 'dra'].includes(body.bible_translation) ? body.bible_translation : 'web';
  if ('rosary_extras' in body) next.rosary_extras = (body.rosary_extras || []).filter((x) => ['opening', 'memorare', 'st-michael'].includes(x));
  if ('favourite' in body) {
    const { key, on } = body.favourite;
    next.favourites = on ? [...new Set([...cur.favourites, key])] : cur.favourites.filter((k) => k !== key);
  }
  if ('reminders' in body) {
    if (!Array.isArray(body.reminders) || body.reminders.length > 20) return jsonError('Up to 20 reminders.');
    next.reminders = body.reminders.map((r) => ({
      id: String(r.id || Math.random().toString(36).slice(2, 10)),
      prayer_key: String(r.prayer_key || ''),
      label: String(r.label || '').slice(0, 60),
      time: TIME.test(r.time) ? r.time : '12:00',
      days: (r.days || [0, 1, 2, 3, 4, 5, 6]).map(Number).filter((d) => d >= 0 && d <= 6),
      enabled: r.enabled !== false,
    }));
  }

  const row = await one(
    `INSERT INTO user_prefs (user_id, voice, rate, text_size, play_song, favourites, hidden, rosary_extras, reminders, prayer_lang, latin_voice, song_breaks, bible_translation, notify_news, notify_reflections, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15, now())
     ON CONFLICT (user_id) DO UPDATE SET voice=$2, rate=$3, text_size=$4, play_song=$5, favourites=$6, hidden=$7,
       rosary_extras=$8, reminders=$9, prayer_lang=$10, latin_voice=$11, song_breaks=$12, bible_translation=$13, notify_news=$14, notify_reflections=$15, updated_at=now()
     RETURNING *`,
    [ctx.user.id, next.voice, next.rate, next.text_size, next.play_song, next.favourites, next.hidden, next.rosary_extras, JSON.stringify(next.reminders), next.prayer_lang, next.latin_voice, next.song_breaks, next.bible_translation, next.notify_news, next.notify_reflections]
  );
  return NextResponse.json({ ...row, rate: Number(row.rate) });
}
