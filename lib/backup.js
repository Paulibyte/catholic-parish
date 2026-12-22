// Database and uploads backups. Runs nightly from the worker; also `npm run backup` by hand.
//   BACKUP_DIR            where copies are kept (default /var/backups/catholic, or ./backups if that cannot be created)
//   BACKUP_KEEP_DAYS      database copies to keep (default 14)
//   BACKUP_RCLONE_REMOTE  optional, e.g. "gdrive:parish-backups" to also copy off the server with rclone
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { one } from './db.js';
import { STORAGE_ROOT } from './storage.js';

const run = (cmd, args, opts = {}) => new Promise((resolve, reject) => {
  const p = spawn(cmd, args, { stdio: ['ignore', 'ignore', 'pipe'], ...opts });
  let err = '';
  p.stderr.on('data', (d) => { err += d; });
  p.on('error', reject);
  p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} exited ${code}: ${err.trim().slice(0, 400)}`))));
});

async function backupDir() {
  for (const d of [process.env.BACKUP_DIR, '/var/backups/catholic', path.resolve('backups')].filter(Boolean)) {
    try { await fs.mkdir(d, { recursive: true, mode: 0o700 }); await fs.access(d, fs.constants.W_OK); return d; } catch {}
  }
  throw new Error('No writable backup folder. Set BACKUP_DIR in .env.local.');
}
const stamp = () => new Date(Date.now() + 3600e3).toISOString().slice(0, 16).replace(/[:T]/g, '-');

async function prune(dir, prefix, keep) {
  const files = (await fs.readdir(dir)).filter((f) => f.startsWith(prefix)).sort();
  for (const f of files.slice(0, Math.max(0, files.length - keep))) await fs.rm(path.join(dir, f), { force: true });
}

export async function runBackup({ withFiles = false } = {}) {
  const started = Date.now();
  const status = { at: new Date().toISOString(), ok: false };
  try {
    const dir = await backupDir();
    const dbFile = path.join(dir, `db-${stamp()}.dump`);
    // Custom format: compressed, and restores table by table with pg_restore.
    await run(process.env.PG_DUMP || 'pg_dump', ['--format=custom', '--no-owner', '--no-privileges', `--file=${dbFile}`, process.env.DATABASE_URL]);
    await fs.chmod(dbFile, 0o600);
    status.db = { file: dbFile, bytes: (await fs.stat(dbFile)).size };
    await prune(dir, 'db-', Number(process.env.BACKUP_KEEP_DAYS) || 14);
    if (withFiles) {
      // Uploaded logos, photos, hymns, slips. The voice cache (tts) is skipped: it can be made again.
      const filesFile = path.join(dir, `files-${stamp()}.tar.gz`);
      await run('tar', ['-czf', filesFile, '--exclude=./tts', '-C', STORAGE_ROOT, '.']);
      await fs.chmod(filesFile, 0o600);
      status.files = { file: filesFile, bytes: (await fs.stat(filesFile)).size };
      await prune(dir, 'files-', 4);
    }
    if (process.env.BACKUP_RCLONE_REMOTE) {
      await run('rclone', ['copy', dir, process.env.BACKUP_RCLONE_REMOTE, '--max-age', '48h']);
      status.offsite = process.env.BACKUP_RCLONE_REMOTE;
    }
    status.ok = true;
  } catch (e) {
    status.error = e.message;
  }
  status.seconds = Math.round((Date.now() - started) / 1000);
  await one(`INSERT INTO app_settings (key, value) VALUES ('last_backup', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`, [status]).catch(() => {});
  return status;
}

/** Called every minute by the worker: back up once a night after 2 am (Nigerian time); files on Sundays. */
export async function maybeBackup() {
  const lagos = new Date(Date.now() + 3600e3);
  if (lagos.getUTCHours() < 2) return null;
  const last = (await one(`SELECT value FROM app_settings WHERE key = 'last_backup'`))?.value;
  const lastDay = last?.at ? new Date(Date.parse(last.at) + 3600e3).toISOString().slice(0, 10) : null;
  const today = lagos.toISOString().slice(0, 10);
  if (lastDay === today && last.ok) return null;
  // after a failure, try again at most once an hour
  if (lastDay === today && !last.ok && Date.now() - Date.parse(last.at) < 3600e3) return null;
  return runBackup({ withFiles: lagos.getUTCDay() === 0 || !last?.files });
}
