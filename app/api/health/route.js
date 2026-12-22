// For uptime monitors (e.g. UptimeRobot): 200 when the app and database are fine, 503 otherwise.
import { one } from '@/lib/db';

export const dynamic = 'force-dynamic';
export async function GET() {
  const started = Date.now();
  try {
    await one('SELECT 1');
    const hb = await one(`SELECT value FROM app_settings WHERE key = 'worker_heartbeat'`);
    const workerAge = hb?.value?.at ? Math.round((Date.now() - Date.parse(hb.value.at)) / 1000) : null;
    return Response.json({ ok: true, db_ms: Date.now() - started, worker_seconds_ago: workerAge, worker_ok: workerAge !== null && workerAge < 600 },
      { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ ok: false }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
