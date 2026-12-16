import { requireSuperPage } from '@/lib/auth';
import { q } from '@/lib/db';
import { getSetting } from '@/lib/settings';
import { fileUrl } from '@/lib/storage';
import DioceseEditor from '@/components/admin/DioceseEditor';

export const dynamic = 'force-dynamic';

export default async function SuperDiocese() {
  await requireSuperPage();
  const [d, leaders] = await Promise.all([getSetting('diocese'), q('SELECT * FROM diocese_leaders ORDER BY sort_order, id')]);
  return <DioceseEditor diocese={{ ...d, logo_url: fileUrl(d.logo_path) }}
    leaders={leaders.map((l) => ({ ...l, created_at: undefined, photo_url: fileUrl(l.photo_path) }))} />;
}
