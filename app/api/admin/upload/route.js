import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { saveUpload, fileUrl } from '@/lib/storage';

import { hit, tooMany } from '@/lib/ratelimit';

export const dynamic = 'force-dynamic';

// kind=logo | hero (home page picture) | song (before prayers) | song-between | song-after (parish prayer song) | audio (human recording for one prayer; returns path only)
export async function POST(req) {
  const fd = await req.formData();
  const kind = fd.get('kind');
  const { ctx, error } = await requireMember({ roles: kind === 'product-photo' ? ['admin', 'finance', 'shop'] : kind === 'project-photo' ? ['admin', 'priest'] : ['audio', 'post-image', 'pdf', 'hall-photo'].includes(kind) ? ['admin', 'priest'] : ['admin'] });
  if (error) return error;
  const lim = await hit(`upload:${ctx.user.id}`, 200, 3600);
  if (!lim.ok) return tooMany(lim.retryAfter, 'Too many uploads');
  const file = fd.get('file');
  if (!file || typeof file === 'string') return jsonError('Choose a file to upload.');
  let rel;
  const storeKind = ['hero', 'post-image', 'hall-photo', 'product-photo', 'project-photo'].includes(kind) ? 'image' : kind.startsWith('song') ? 'song' : kind;
  try { rel = await saveUpload(ctx.parish.id, storeKind, file); } catch (e) { return jsonError(e.message); }

  if (kind === 'logo') await one('UPDATE parishes SET logo_path = $1 WHERE id = $2', [rel, ctx.parish.id]);
  if (kind === 'hero') await one('UPDATE parishes SET hero_image_path = $1 WHERE id = $2', [rel, ctx.parish.id]);
  const SONG_COL = { song: 'prayer_song', 'song-between': 'prayer_between', 'song-after': 'prayer_after' };
  if (SONG_COL[kind]) {
    const col = SONG_COL[kind];
    const title = String(fd.get('title') || '').trim().slice(0, 120) || file.name.replace(/\.[^.]+$/, '');
    await one(`UPDATE parishes SET ${col}_path = $1, ${col}_title = $2 WHERE id = $3`, [rel, title, ctx.parish.id]);
  }
  return NextResponse.json({ ok: true, path: rel, url: fileUrl(rel) });
}
