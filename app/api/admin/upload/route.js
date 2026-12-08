import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { saveUpload, fileUrl } from '@/lib/storage';

export const dynamic = 'force-dynamic';

// kind=logo | hero (home page picture) | song (parish prayer song) | audio (human recording for one prayer; returns path only)
export async function POST(req) {
  const fd = await req.formData();
  const kind = fd.get('kind');
  const { ctx, error } = await requireMember({ roles: kind === 'audio' ? ['admin', 'priest'] : ['admin'] });
  if (error) return error;
  const file = fd.get('file');
  if (!file || typeof file === 'string') return jsonError('Choose a file to upload.');
  let rel;
  try { rel = await saveUpload(ctx.parish.id, kind === 'hero' ? 'image' : kind, file); } catch (e) { return jsonError(e.message); }

  if (kind === 'logo') await one('UPDATE parishes SET logo_path = $1 WHERE id = $2', [rel, ctx.parish.id]);
  if (kind === 'hero') await one('UPDATE parishes SET hero_image_path = $1 WHERE id = $2', [rel, ctx.parish.id]);
  if (kind === 'song') {
    const title = String(fd.get('title') || '').trim() || file.name.replace(/\.[^.]+$/, '');
    await one('UPDATE parishes SET prayer_song_path = $1, prayer_song_title = $2 WHERE id = $3', [rel, title, ctx.parish.id]);
  }
  return NextResponse.json({ ok: true, path: rel, url: fileUrl(rel) });
}
