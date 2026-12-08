import { NextResponse } from 'next/server';
import { jsonError, requireSuper } from '@/lib/auth';
import { saveUpload, fileUrl } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const { error } = await requireSuper();
  if (error) return error;
  const file = (await req.formData()).get('file');
  if (!file || typeof file === 'string') return jsonError('Choose an image.');
  try {
    const rel = await saveUpload('platform', 'image', file);
    return NextResponse.json({ path: rel, url: fileUrl(rel) });
  } catch (e) { return jsonError(e.message); }
}
