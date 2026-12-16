import { requireSuperPage } from '@/lib/auth';
import { q } from '@/lib/db';
import { getSetting } from '@/lib/settings';
import FcmSetup from '@/components/admin/FcmSetup';

export const dynamic = 'force-dynamic';

export default async function SuperNotifications() {
  await requireSuperPage();
  const [fcm, counts] = await Promise.all([
    getSetting('fcm'),
    q(`SELECT kind, COUNT(*)::int AS n FROM push_devices GROUP BY kind`),
  ]);
  const c = Object.fromEntries(counts.map((r) => [r.kind, r.n]));
  return <FcmSetup fcm={fcm.project_id ? { project_id: fcm.project_id, client_email: fcm.client_email } : null} counts={{ web: c.webpush || 0, app: c.fcm || 0 }} />;
}
