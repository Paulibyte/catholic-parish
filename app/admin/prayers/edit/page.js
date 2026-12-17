import { redirect } from 'next/navigation';
import { getCurrent } from '@/lib/auth';
import { q } from '@/lib/db';
import { fileUrl } from '@/lib/storage';
import { CATEGORIES } from '@/lib/content/prayers.js';
import PrayerEditor from '@/components/admin/PrayerEditor';

export const dynamic = 'force-dynamic';

export default async function EditPrayer({ searchParams }) {
  const ctx = await getCurrent();
  if (!['admin', 'priest'].includes(ctx.role) && !ctx.user.is_super_admin) redirect(ctx.role === 'finance' ? '/admin/giving' : ctx.role === 'catechist' ? '/admin/chat' : ctx.role === 'shop' ? '/admin/shop' : '/app');
  const { parish } = ctx;
  const rows = await q('SELECT * FROM prayers WHERE (parish_id IS NULL OR parish_id = $1) ORDER BY parish_id NULLS LAST', [parish.id]);
  const byKey = {};
  for (const r of rows) if (!byKey[r.key]) byKey[r.key] = r;
  const p = searchParams.key ? byKey[searchParams.key] : null;
  const initial = p
    ? { key: p.key, title: p.title, category: p.category, summary: p.summary || '', body: p.body, body_la: p.body_la || [], audio_path: p.audio_path, audio_url: fileUrl(p.audio_path), sort_order: p.sort_order, is_active: p.is_active, isNew: false }
    : { key: '', title: '', category: 'parish', summary: '', body: [{ t: 'text', v: '' }], body_la: [], audio_path: null, sort_order: 100, is_active: true, isNew: true };
  return (
    <PrayerEditor initial={initial}
      categories={[...CATEGORIES, { key: 'parish', label: 'Parish Prayers' }]}
      library={Object.values(byKey).map((r) => ({ key: r.key, title: r.title })).sort((a, b) => a.title.localeCompare(b.title))} />
  );
}
