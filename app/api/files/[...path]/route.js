import fs from 'node:fs/promises';
import path from 'node:path';
import { MIME, resolveStored } from '@/lib/storage';
import { getCurrent } from '@/lib/auth';
import { one } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req, { params }) {
  const rel = params.path.join('/');
  if (rel.startsWith('tts/')) return new Response('Not found', { status: 404 });
  // Transfer slips are private: only the parish finance team and the member who sent it.
  const proof = rel.match(/^parish-(\d+)\/proof\//);
  if (proof) {
    const ctx = await getCurrent();
    const finance = ctx?.parish?.id === Number(proof[1]) && ['admin', 'finance'].includes(ctx.role);
    const mine = ctx && (await one('SELECT 1 FROM gifts WHERE proof_path = $1 AND user_id = $2', [rel, ctx.user.id]));
    if (!finance && !mine && !ctx?.user?.is_super_admin) return new Response('Not found', { status: 404 });
  }
  const abs = resolveStored(rel);
  if (!abs) return new Response('Not found', { status: 404 });
  let data;
  try { data = await fs.readFile(abs); } catch { return new Response('Not found', { status: 404 }); }
  const type = MIME[path.extname(abs).toLowerCase()] || 'application/octet-stream';
  const headers = { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Cache-Control': proof ? 'private, no-store' : 'public, max-age=86400' };
  if (type === 'image/svg+xml') headers['Content-Security-Policy'] = "default-src 'none'; style-src 'unsafe-inline'";
  if (type === 'application/vnd.android.package-archive') {
    headers['Content-Disposition'] = 'attachment; filename="parish-connect.apk"';
    headers['Cache-Control'] = 'no-cache';
  }

  // Range requests let audio players seek through songs and recordings.
  const range = req.headers.get('range')?.match(/bytes=(\d*)-(\d*)/);
  if (range) {
    const start = range[1] ? Number(range[1]) : 0;
    const end = range[2] ? Math.min(Number(range[2]), data.length - 1) : data.length - 1;
    if (start > end || start >= data.length) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${data.length}` } });
    return new Response(data.subarray(start, end + 1), {
      status: 206, headers: { ...headers, 'Content-Range': `bytes ${start}-${end}/${data.length}`, 'Content-Length': String(end - start + 1) },
    });
  }
  return new Response(data, { headers: { ...headers, 'Content-Length': String(data.length) } });
}
