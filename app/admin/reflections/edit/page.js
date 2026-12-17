import { redirect } from 'next/navigation';
import { getCurrent } from '@/lib/auth';
import { one } from '@/lib/db';
import { fileUrl } from '@/lib/storage';
import { dayFor, todayISO } from '@/lib/liturgy/today';
import { readingsFor } from '@/lib/liturgy/readings';
import ReflectionEditor from '@/components/admin/ReflectionEditor';

export const dynamic = 'force-dynamic';

export default async function EditReflection({ searchParams }) {
  const ctx = await getCurrent();
  if (!['admin', 'priest'].includes(ctx.role) && !ctx.user.is_super_admin) redirect(ctx.role === 'finance' ? '/admin/giving' : ctx.role === 'catechist' ? '/admin/chat' : ctx.role === 'shop' ? '/admin/shop' : '/app');
  const r = searchParams.id ? await one(`SELECT *, to_char(day, 'YYYY-MM-DD') AS d FROM reflections WHERE id = $1 AND parish_id = $2`, [Number(searchParams.id) || 0, ctx.parish.id]) : null;
  const day = r?.d || todayISO();
  const gospelFor = (d) => readingsFor(dayFor(d)).sets.at(-1)?.items.find((i) => i.kind === 'gospel')?.ref || '';
  return <ReflectionEditor initial={r ? { id: r.id, day: r.d, title: r.title, scripture: r.scripture || '', body: r.body, audio_path: r.audio_path, audio_url: fileUrl(r.audio_path), author_name: r.author_name || '', status: r.status }
    : { day, title: '', scripture: gospelFor(day), body: '', audio_path: null, author_name: ctx.user.name, status: 'published' }} />;
}
