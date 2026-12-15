import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCurrent } from '@/lib/auth';
import { one } from '@/lib/db';
import { fileUrl } from '@/lib/storage';
import { prettyDate } from '@/lib/liturgy/today';
import { readerProps } from '@/lib/readerProps';
import Reader from '@/components/Reader';

export const dynamic = 'force-dynamic';

export default async function Reflection({ params }) {
  const ctx = await getCurrent();
  const r = await one(`SELECT *, to_char(day, 'YYYY-MM-DD') AS d FROM reflections WHERE id = $1 AND parish_id = $2 AND status = 'published'`, [Number(params.id) || 0, ctx.parish.id]);
  if (!r) notFound();
  const blocks = [
    ...(r.scripture ? [{ t: 'rubric', v: r.scripture }] : []),
    ...r.body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean).map((v) => ({ t: 'text', v })),
  ];
  return (
    <div className="page">
      <p className="small muted" style={{ margin: '0 0 4px' }}>{prettyDate(r.d)}{r.author_name ? ` · ${r.author_name}` : ''}</p>
      <Reader title={r.title} blocks={blocks} audioUrl={fileUrl(r.audio_path)} latinAvailable={false} {...await readerProps(ctx)} songs={{}} />
      <p style={{ marginTop: 16 }}><Link href={`/app/today?date=${r.d}`}>Readings for this day &rsaquo;</Link> &nbsp; <Link href="/app/reflections">All reflections</Link></p>
    </div>
  );
}
