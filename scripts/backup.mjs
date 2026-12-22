// Run a backup now:  npm run backup        (database only)
//                    npm run backup -- --files   (database and uploaded files)
import './env.mjs';
import { runBackup } from '../lib/backup.js';
const r = await runBackup({ withFiles: process.argv.includes('--files') });
console.log(JSON.stringify(r, null, 2));
process.exit(r.ok ? 0 : 1);
