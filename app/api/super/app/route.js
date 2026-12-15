import { NextResponse } from 'next/server';
import { jsonError, requireSuper } from '@/lib/auth';
import { getSetting, setSetting } from '@/lib/settings';
import { saveUpload } from '@/lib/storage';

export const dynamic = 'force-dynamic';

// Upload a new Android APK (optional) and/or update its version and release notes.
export async function POST(req) {
  const { error } = await requireSuper();
  if (error) return error;
  const fd = await req.formData();
  const cur = await getSetting('app');
  const next = { ...cur, version: String(fd.get('version') || cur.version || '').trim().slice(0, 30), notes: String(fd.get('notes') ?? cur.notes ?? '').trim().slice(0, 1000) };
  const file = fd.get('file');
  if (file && typeof file !== 'string' && file.size) {
    try { next.apk_path = await saveUpload('platform', 'apk', file); } catch (e) { return jsonError(e.message); }
    next.apk_size = file.size;
    next.updated_at = new Date().toISOString();
  }
  if (fd.get('remove') === '1') Object.assign(next, { apk_path: null, apk_size: 0 });
  await setSetting('app', next);
  return NextResponse.json(next);
}
