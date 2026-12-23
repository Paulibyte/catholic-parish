import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { VOICE_IDS, CATALOGUE, MAX_PARISH_VOICES } from '@/lib/voices';

export const dynamic = 'force-dynamic';
const HEX = /^#[0-9a-fA-F]{6}$/;
const TEXT_FIELDS = ['name', 'diocese', 'address', 'phone', 'email', 'motto', 'prayer_song_title', 'prayer_between_title', 'prayer_after_title'];

export async function PUT(req) {
  const { ctx, error } = await requireMember({ roles: ['admin'] });
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  const sets = [], vals = [];
  const set = (col, v) => { vals.push(v); sets.push(`${col} = $${vals.length}`); };

  for (const f of TEXT_FIELDS) if (f in b) set(f, String(b[f] ?? '').trim().slice(0, 300) || null);
  if ('name' in b && !String(b.name || '').trim()) return jsonError('Parish name is required.');
  for (const f of ['primary_color', 'accent_color']) if (f in b) { if (!HEX.test(b[f])) return jsonError('Colours must look like #6b1d2a.'); set(f, b[f]); }
  if ('voices' in b) {
    const ids = [...new Set(Array.isArray(b.voices) ? b.voices : [])].filter((id) => CATALOGUE.some((v) => v.id === id));
    if (!ids.length) return jsonError('Choose at least one voice for members.');
    if (ids.length > MAX_PARISH_VOICES) return jsonError(`Choose at most ${MAX_PARISH_VOICES} voices.`);
    set('voices', ids);
    if ('default_voice' in b && !ids.includes(b.default_voice)) return jsonError('The default voice must be one of the chosen voices.');
  }
  if ('default_voice' in b) { if (!VOICE_IDS.has(b.default_voice)) return jsonError('Unknown voice.'); set('default_voice', b.default_voice); }
  if ('join_requires_approval' in b) set('join_requires_approval', Boolean(b.join_requires_approval));
  if ('logo_path' in b && b.logo_path === null) set('logo_path', null);
  if ('hero_image_path' in b && b.hero_image_path === null) set('hero_image_path', null);
  for (const c of ['prayer_song_path', 'prayer_between_path', 'prayer_after_path']) if (c in b && b[c] === null) set(c, null);
  if (!sets.length) return jsonError('Nothing to update.');

  vals.push(ctx.parish.id);
  const row = await one(`UPDATE parishes SET ${sets.join(', ')} WHERE id = $${vals.length} RETURNING *`, vals);
  delete row.paystack_secret_enc; // never send the encrypted Paystack key to the browser
  return NextResponse.json(row);
}
