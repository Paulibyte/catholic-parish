// Parish Connect background worker. Start with: pm2 start scripts/worker.mjs --name catholic-worker
import './env.mjs';
import { runJobs } from '../lib/jobs.js';
import { maybeBackup } from '../lib/backup.js';
import { one } from '../lib/db.js';

const EVERY = 60 * 1000;
async function tick() {
  try {
    const r = await runJobs();
    if (r.posts || r.reflections || r.pushed) console.log(new Date().toISOString(), 'notifications:', JSON.stringify(r));
  } catch (e) { console.error(new Date().toISOString(), 'worker error:', e.message); }
  // Heartbeat: the System page and /api/health show the worker is alive.
  await one(`INSERT INTO app_settings (key, value) VALUES ('worker_heartbeat', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`, [{ at: new Date().toISOString(), pid: process.pid }]).catch(() => {});
  if (!backingUp) {
    backingUp = true;
    maybeBackup().then((b) => b && console.log(new Date().toISOString(), 'backup:', b.ok ? `ok ${b.db?.bytes} bytes` : `FAILED ${b.error}`)).catch((e) => console.error('backup error:', e.message)).finally(() => { backingUp = false; });
  }
}
let backingUp = false;
console.log('Parish Connect worker started; checking every minute.');
await tick();
setInterval(tick, EVERY);
