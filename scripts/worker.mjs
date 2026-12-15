// Parish Connect background worker. Start with: pm2 start scripts/worker.mjs --name catholic-worker
import './env.mjs';
import { runJobs } from '../lib/jobs.js';

const EVERY = 60 * 1000;
async function tick() {
  try {
    const r = await runJobs();
    if (r.posts || r.reflections || r.pushed) console.log(new Date().toISOString(), 'notifications:', JSON.stringify(r));
  } catch (e) { console.error(new Date().toISOString(), 'worker error:', e.message); }
}
console.log('Parish Connect worker started; checking every minute.');
await tick();
setInterval(tick, EVERY);
