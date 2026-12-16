import { requireSuperPage } from '@/lib/auth';
import { getSetting } from '@/lib/settings';
import { fileUrl } from '@/lib/storage';
import DioceseHymns from '@/components/admin/DioceseHymns';

export const dynamic = 'force-dynamic';

export default async function SuperHymns() {
  await requireSuperPage();
  const s = await getSetting('songs');
  const slots = Object.fromEntries(['before', 'between', 'after'].map((k) => [k, s[k] ? { title: s[k].title, url: fileUrl(s[k].path) } : null]));
  return <DioceseHymns slots={slots} />;
}
