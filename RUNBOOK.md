# Parish Connect: running it day to day

This is the checklist for whoever looks after the server (catholic.jobtins.com, app folder `/var/www/catholic`).

## The two processes

| PM2 name          | What it does                                                                                  |
|-------------------|-----------------------------------------------------------------------------------------------|
| `catholic`        | The website and app (port 3030, behind Caddy)                                                 |
| `catholic-worker` | Every minute: notifications, reflections, pledge reminders, unpaid shop orders, nightly backup |

```bash
pm2 list                                   # both should be "online"
pm2 logs catholic --lines 50 --nostream    # recent website log
pm2 logs catholic-worker --lines 50 --nostream
pm2 restart catholic catholic-worker
```

If `catholic-worker` is missing:
```bash
cd /var/www/catholic && pm2 start scripts/worker.mjs --name catholic-worker --cwd /var/www/catholic && pm2 save
```

Keep logs from filling the disk (one time):
```bash
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 14
```

Make PM2 come back after a reboot (one time): `pm2 startup` (run the command it prints), then `pm2 save`.

## Checking health

- **Platform owner → System** (`/super/system`): the worker, the last backup, free disk space, members, and errors reported by phones. Red lights mean action is needed.
- **`https://catholic.jobtins.com/api/health`** returns `{"ok":true,...}` with status 200 when the app and database are fine. Add it to a free uptime monitor (e.g. UptimeRobot, every 5 minutes) to get an email if the site goes down.

## Updating to a new version

On your PC: copy the new files into `parish-app`, then `git add . && git commit -m "..." && git push`. On the server:
```bash
cd /var/www/catholic
git pull
npm install
npm run db:migrate
npm run build
pm2 restart catholic catholic-worker
```
`db:migrate` is safe to run any number of times.

**If an update breaks something**, go back to the previous version:
```bash
cd /var/www/catholic
git log --oneline -5            # find the commit before the update
git checkout <that-commit> -- .  # restore its files
npm install && npm run build && pm2 restart catholic catholic-worker
```
(Database changes are only ever additions, so older code runs on the newer database.)

## Backups

The worker backs up every night after 2 am (Nigerian time):
- **Database** every night → `/var/backups/catholic/db-YYYY-MM-DD-HH-MM.dump` (last 14 kept)
- **Uploaded files** (logos, photos, hymns, transfer slips, chat files) on Sundays → `files-....tar.gz` (last 4 kept). The voice cache is skipped because it can be rebuilt.

Run one now: `npm run backup` (database) or `npm run backup -- --files` (both), or press **Back up now** on the System page.

Settings in `.env.local` (all optional): `BACKUP_DIR`, `BACKUP_KEEP_DAYS`, `BACKUP_RCLONE_REMOTE`, `PG_DUMP` (path to `pg_dump` if it is not on the PATH).

### Off-site copy (important)

Backups on the same server are lost if the server is lost. Do at least one of these:

**A. Download to your PC weekly** (PowerShell on your PC):
```powershell
scp root@179.67.208.72:/var/backups/catholic/db-*.dump "$HOME\Documents\parish-backups\"
```

**B. Automatic copy to Google Drive with rclone** (on the server, once):
```bash
apt install -y rclone
rclone config            # create a remote called gdrive (choose "drive", follow the steps)
echo 'BACKUP_RCLONE_REMOTE=gdrive:parish-connect-backups' >> /var/www/catholic/.env.local
pm2 restart catholic-worker
```
After the next backup, the System page shows "Also copied to gdrive:...".

### Restoring

**Database** (replaces the live data, so do this only to recover from a disaster):
```bash
pm2 stop catholic catholic-worker
cd /var/www/catholic && set -a && . ./.env.local && set +a
pg_restore --clean --if-exists --no-owner --dbname="$DATABASE_URL" /var/backups/catholic/db-2026-12-21-02-01.dump
pm2 start catholic catholic-worker
```
To look at an old backup without touching live data, restore it into a new database instead (`createdb parish_check` and use that in `--dbname`).

**Files:**
```bash
tar -xzf /var/backups/catholic/files-2026-12-20-02-01.tar.gz -C /var/www/catholic/storage
```

## Secrets (`.env.local`)

- `SESSION_SECRET` signs everyone's sign-in **and** encrypts the saved Paystack secret keys. **Never change it casually**: everyone would be signed out and the Paystack keys would have to be entered again. Change it only if you think it leaked.
- Keep a copy of `.env.local` somewhere safe and private (not in GitHub). Without it, a restored database cannot be used with the saved Paystack keys.
- Never commit `.env.local`, the Android signing key, or `google-services.json`.

## Common requests

| Request | What to do |
|---|---|
| "I forgot my password" | Parish Admin → Members → **Reset password**. Give the temporary password in person or by phone; they choose their own at next sign-in. |
| "I lost my phone" | They sign in on another device → Me → **Sign out other devices**, or the admin resets their password (this also signs out every device). |
| "Please delete my account" | They can do it under Me → Account & security. Records of money paid stay with the parish as financial records. |
| "How do I use the app?" | Send them the guide: `https://catholic.jobtins.com/help` (staff: `/help?for=finance`, `admin`, `priest`, `shop`, `catechist`). |
| "How do I install it on my iPhone?" | Open the site in Safari → Share → Add to Home Screen. The steps also show under Me. |
| "Too many attempts, try again later" | Sign-in locks for 15 minutes after 8 wrong passwords for one account, or 30 attempts from one connection. It unlocks by itself. |
| A payment shows as not confirmed | Giving → Transfers to confirm. For online payments, open the payment and use **Check with Paystack**. |
| Who changed something? | Parish Admin → **Activity**: payments confirmed or rejected, Paystack keys, bank accounts, members, cancellations. |

## Built-in protections (for reference)

- Sign-in and sign-up limits; limits on uploads, payments started, and paid voice generation (the voice cache means common prayers are free after the first time).
- Changing a password, resetting it, or "sign out other devices" ends every other session immediately.
- Pending or blocked members only see the "awaiting approval / on hold" page.
- Security headers on every page (content security policy, no framing, HTTPS only).
- Private files (transfer slips, chat photos and voice notes) are only served to the people allowed to see them.
- Paystack payments are always checked with Paystack directly, and webhooks must carry the parish's Paystack signature.
- Every sensitive action is written to the activity log, which cannot be edited.
