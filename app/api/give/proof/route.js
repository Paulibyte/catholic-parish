// Members upload a photo/PDF of their transfer slip.
import { NextResponse } from 'next/server';
import path from 'node:path';
import { jsonError, requireMember } from '@/lib/auth';
import { saveUpload, fileUrl } from '@/lib/storage';

import { hit, tooMany } from '@/lib/ratelimit';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const { ctx, error } = await requireMember();
  if (error) return error;
  const lim = await hit(`upload:${ctx.user.id}`, 60, 3600);
  if (!lim.ok) return tooMany(lim.retryAfter, 'Too many uploads');
  const file = (await req.formData()).get('file');
  if (!file || typeof file === 'string') return jsonError('Choose a photo of the transfer slip.');
  const kind = path.extname(file.name || '').toLowerCase() === '.pdf' ? 'pdf' : 'image';
  try {
    const rel = await saveUpload(ctx.parish.id, kind, file);
    // keep proofs in their own folder so other members' uploads cannot be referenced
    const fs = await import('node:fs/promises');
    const { resolveStored } = await import('@/lib/storage');
    const target = `parish-${ctx.parish.id}/proof/${path.basename(rel)}`;
    await fs.mkdir(path.dirname(resolveStored(target)), { recursive: true });
    await fs.rename(resolveStored(rel), resolveStored(target));
    return NextResponse.json({ path: target, url: fileUrl(target) });
  } catch (e) { return jsonError(e.message); }
}
