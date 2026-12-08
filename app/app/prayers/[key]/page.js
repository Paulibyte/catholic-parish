import { notFound } from 'next/navigation';
import { getCurrent } from '@/lib/auth';
import { prayerMap, expandBlocks } from '@/lib/prayers';
import { readerProps } from '@/lib/readerProps';
import { fileUrl } from '@/lib/storage';
import Reader from '@/components/Reader';

export const dynamic = 'force-dynamic';

export default async function PrayerPage({ params }) {
  const ctx = await getCurrent();
  const map = await prayerMap(ctx.parish.id);
  const p = map[params.key];
  if (!p) notFound();
  return (
    <div className="page">
      <Reader title={p.title} summary={p.summary} prayerKey={p.key} audioUrl={fileUrl(p.audio_path)}
        blocks={expandBlocks(p.body, map)} {...await readerProps(ctx)} />
    </div>
  );
}
