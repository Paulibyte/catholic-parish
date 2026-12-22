// Photos, voice notes and PDFs sent in chat. Stored privately under parish-<id>/chat/.
import { NextResponse } from 'next/server';
import path from 'node:path';
import { jsonError, requireMember } from '@/lib/auth';
import { saveUpload } from '@/lib/storage';

import { hit, tooMany } from '@/lib/ratelimit';

export const dynamic = 'force-dynamic';
export async function POST(req) {
  const { ctx, error } = await requireMember();
  if (error) return error;
  const lim = await hit(`upload:${ctx.user.id}`, 60, 3600);
  if (!lim.ok) return tooMany(lim.retryAfter, 'Too many uploads');
  const file = (await req.formData()).get('file');
  if (!file || typeof file === 'string') return jsonError('Choose a file.');
  const ext = path.extname(file.name || '').toLowerCase();
  const kind = ext === '.pdf' ? 'pdf' : ['.webm', '.ogg', '.m4a', '.mp4', '.aac', '.mp3'].includes(ext) ? 'voice' : 'image';
  try {
    const rel = await saveUpload(ctx.parish.id, kind, file, 'chat');
    return NextResponse.json({ path: rel, kind });
  } catch (e) { return jsonError(e.message); }
}
