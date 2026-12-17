import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

export const STORAGE_ROOT = path.resolve(process.env.STORAGE_DIR || './storage');

const KINDS = {
  logo: { exts: ['.png', '.jpg', '.jpeg', '.webp', '.svg'], max: 3 * 1024 * 1024 },
  image: { exts: ['.png', '.jpg', '.jpeg', '.webp'], max: 5 * 1024 * 1024 },
  apk: { exts: ['.apk'], max: 200 * 1024 * 1024 },
  pdf: { exts: ['.pdf'], max: 25 * 1024 * 1024 },
  song: { exts: ['.mp3', '.m4a', '.aac', '.ogg', '.wav'], max: 15 * 1024 * 1024 },
  audio: { exts: ['.mp3', '.m4a', '.aac', '.ogg', '.wav'], max: 25 * 1024 * 1024 },
  voice: { exts: ['.webm', '.ogg', '.m4a', '.mp4', '.aac', '.mp3'], max: 10 * 1024 * 1024 },
};

/** scope: a parish id, or 'platform' for diocese/owner uploads. folder: optional sub-folder used instead of the kind (e.g. 'chat'). */
export async function saveUpload(scope, kind, file, folder = null) {
  const rule = KINDS[kind];
  if (!rule) throw new Error('Unknown upload type.');
  const ext = path.extname(file.name || '').toLowerCase();
  if (!rule.exts.includes(ext)) throw new Error(`Allowed file types: ${rule.exts.join(', ')}`);
  if (file.size > rule.max) throw new Error(`File is too large (max ${Math.round(rule.max / 1048576)} MB).`);
  const rel = path.posix.join(scope === 'platform' ? 'platform' : `parish-${scope}`, folder || kind, `${Date.now()}-${crypto.randomBytes(folder ? 12 : 4).toString('hex')}${ext}`);
  const abs = path.join(STORAGE_ROOT, rel);
  await fs.mkdir(path.dirname(abs), { recursive: true });
  await fs.writeFile(abs, Buffer.from(await file.arrayBuffer()));
  return rel;
}

/** Resolve a stored relative path safely inside the storage root. */
export function resolveStored(rel) {
  const abs = path.resolve(STORAGE_ROOT, rel);
  if (!abs.startsWith(STORAGE_ROOT + path.sep)) return null;
  return abs;
}

export const fileUrl = (rel) => (rel ? `/api/files/${rel}` : null);

export const MIME = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.apk': 'application/vnd.android.package-archive',
  '.pdf': 'application/pdf',
  '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.webm': 'audio/webm', '.mp4': 'audio/mp4',
};
