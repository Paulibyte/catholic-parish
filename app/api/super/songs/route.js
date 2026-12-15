import { NextResponse } from 'next/server';
import { jsonError, requireSuper } from '@/lib/auth';
import { getSetting, setSetting } from '@/lib/settings';
import { saveUpload } from '@/lib/storage';
import { SLOTS } from '@/lib/songs';

export const dynamic = 'force-dynamic';

// Diocese-wide default hymns. form: slot=before|between|after, file?, title?, remove=1?
export async function POST(req) {
  const { error } = await requireSuper();
  if (error) return error;
  const fd = await req.formData();
  const slot = String(fd.get('slot'));
  if (!SLOTS[slot]) return jsonError('Unknown slot.');
  const songs = await getSetting('songs');
  if (fd.get('remove') === '1') {
    songs[slot] = null;
  } else {
    const file = fd.get('file');
    const title = String(fd.get('title') || '').trim().slice(0, 120);
    if (file && typeof file !== 'string' && file.size) {
      try { songs[slot] = { path: await saveUpload('platform', 'song', file), title: title || file.name.replace(/\.[^.]+$/, '') }; }
      catch (e) { return jsonError(e.message); }
    } else if (songs[slot]) songs[slot] = { ...songs[slot], title: title || songs[slot].title };
    else return jsonError('Choose an audio file.');
  }
  await setSetting('songs', songs);
  return NextResponse.json(songs);
}
