import fs from 'node:fs/promises';
import { requireSuperPage } from '@/lib/auth';
import { q, one } from '@/lib/db';
import { STORAGE_ROOT } from '@/lib/storage';
import { ttsEnabled } from '@/lib/voices';
import RunBackupButton from '@/components/admin/RunBackupButton';

export const dynamic = 'force-dynamic';
const size = (b) => (b == null ? '\u2013' : b > 1e9 ? `${(b / 1e9).toFixed(1)} GB` : b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.round(b / 1e3)} KB`);
const ago = (iso) => { if (!iso) return 'never'; const s = Math.round((Date.now() - Date.parse(iso)) / 1000); return s < 90 ? `${s} seconds ago` : s < 5400 ? `${Math.round(s / 60)} minutes ago` : s < 172800 ? `${Math.round(s / 3600)} hours ago` : `${Math.round(s / 86400)} days ago`; };

export default async function System() {
  await requireSuperPage();
  const [db, hb, bk, errors, counts, audit] = await Promise.all([
    one('SELECT pg_database_size(current_database())::bigint AS bytes, version() AS v'),
    one(`SELECT value FROM app_settings WHERE key = 'worker_heartbeat'`),
    one(`SELECT value FROM app_settings WHERE key = 'last_backup'`),
    q(`SELECT e.*, u.name FROM client_errors e LEFT JOIN users u ON u.id = e.user_id ORDER BY e.id DESC LIMIT 40`),
    one(`SELECT (SELECT COUNT(*) FROM users WHERE deleted_at IS NULL)::int AS users, (SELECT COUNT(*) FROM parishes)::int AS parishes,
      (SELECT COUNT(*) FROM users WHERE last_login_at > now() - interval '7 days')::int AS active7, (SELECT COUNT(*) FROM push_devices)::int AS devices`),
    q(`SELECT a.*, u.name FROM audit_log a LEFT JOIN users u ON u.id = a.user_id WHERE a.parish_id IS NULL ORDER BY a.id DESC LIMIT 20`),
  ]);
  let disk = null;
  try { const s = await fs.statfs(STORAGE_ROOT); disk = { free: s.bavail * s.bsize, total: s.blocks * s.bsize }; } catch {}
  const worker = hb?.value?.at ? Date.now() - Date.parse(hb.value.at) < 600e3 : false;
  const backup = bk?.value;
  const backupOk = backup?.ok && Date.now() - Date.parse(backup.at) < 36 * 3600e3;
  const diskOk = disk ? disk.free / disk.total > 0.1 : true;
  const Light = ({ ok, children }) => <div className="tile"><div className="small muted">{ok ? '\u{1F7E2}' : '\u{1F534}'} {children[0]}</div><div className="n" style={{ fontSize: '1rem' }}>{children[1]}</div><div className="small muted">{children[2]}</div></div>;
  return (
    <>
      <h1>System</h1>
      <div className="stat-row">
        <Light ok={worker}>{['Background worker', worker ? 'Running' : 'Not running', `last seen ${ago(hb?.value?.at)}`]}</Light>
        <Light ok={backupOk}>{['Backups', backup ? (backup.ok ? 'OK' : 'FAILED') : 'None yet', backup ? `${ago(backup.at)} \u00B7 ${size(backup.db?.bytes)}` : 'runs nightly after 2 am']}</Light>
        <Light ok={diskOk}>{['Disk space', disk ? `${size(disk.free)} free` : '\u2013', disk ? `of ${size(disk.total)}` : '']}</Light>
        <Light ok>{['Database', size(Number(db.bytes)), db.v.split(' ').slice(0, 2).join(' ')]}</Light>
      </div>
      {!worker && <p className="err">The worker is not running, so notifications, reminders and backups have stopped. On the server run: <code>pm2 restart catholic-worker</code> (or start it, see the runbook).</p>}
      {backup && !backup.ok && <p className="err">Last backup failed: {backup.error}</p>}
      <div className="card">
        <b>Backups</b>
        <p className="small" style={{ margin: '6px 0' }}>{backup?.db ? <>Database: <code>{backup.db.file}</code> ({size(backup.db.bytes)})</> : 'No database backup yet.'}{backup?.files && <><br />Files: <code>{backup.files.file}</code> ({size(backup.files.bytes)})</>}{backup?.offsite && <><br />Also copied to {backup.offsite}</>}</p>
        <p className="small muted">Copies stay on this server. A server failure can still lose them, so copy them elsewhere regularly (see RUNBOOK.md, &ldquo;Off-site copy&rdquo;).</p>
        <RunBackupButton />
      </div>
      <div className="stat-row">
        <div className="tile"><div className="small muted">Parishes</div><div className="n">{counts.parishes}</div></div>
        <div className="tile"><div className="small muted">Members</div><div className="n">{counts.users}</div></div>
        <div className="tile"><div className="small muted">Active this week</div><div className="n">{counts.active7}</div></div>
        <div className="tile"><div className="small muted">Phones with alerts</div><div className="n">{counts.devices}</div></div>
      </div>
      <p className="small muted">Natural voices: {ttsEnabled() ? 'on' : 'off'} &middot; Node {process.version} &middot; health check: <code>/api/health</code></p>
      <h2>Errors from phones and browsers</h2>
      <div className="card" style={{ padding: 8, overflowX: 'auto' }}><table className="tbl"><tbody>
        {errors.map((e) => <tr key={e.id}><td className="small" style={{ whiteSpace: 'nowrap' }}>{ago(e.created_at.toISOString())}</td><td className="small">{e.url}</td><td className="small"><b>{e.message}</b><div className="muted">{e.name || 'signed out'} &middot; {(e.ua || '').slice(0, 60)}</div></td></tr>)}
        {!errors.length && <tr><td className="small muted">No errors reported. {'\u{1F389}'}</td></tr>}
      </tbody></table></div>
      <h2>Platform activity</h2>
      <div className="card" style={{ padding: 8 }}><table className="tbl"><tbody>
        {audit.map((a) => <tr key={a.id}><td className="small">{ago(a.created_at.toISOString())}</td><td>{a.name}</td><td className="small">{a.action}</td></tr>)}
        {!audit.length && <tr><td className="small muted">Nothing yet.</td></tr>}
      </tbody></table></div>
    </>
  );
}
