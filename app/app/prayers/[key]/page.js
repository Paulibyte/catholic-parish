import { notFound, redirect } from 'next/navigation';
import { isEasterSeason } from '@/lib/liturgy';
import { getCurrent } from '@/lib/auth';
import { prayerMap, prayerRoot, hasLatin } from '@/lib/prayers';
import { readerProps } from '@/lib/readerProps';
import { fileUrl } from '@/lib/storage';
import Reader from '@/components/Reader';

export const dynamic = 'force-dynamic';

export default async function PrayerPage({ params, searchParams }) {
  if (params.key === 'angelus' && searchParams.autoplay && isEasterSeason()) redirect('/app/prayers/regina-caeli?autoplay=1');
  const ctx = await getCurrent();
  const map = await prayerMap(ctx.parish.id);
  const p = map[params.key];
  if (!p) notFound();
  const blocks = prayerRoot(p, map);
  return (
    <div className="page">
      <Reader latinAvailable={hasLatin(blocks)} title={p.title} summary={p.summary} prayerKey={p.key} audioUrl={fileUrl(p.audio_path)}
        blocks={blocks} {...await readerProps(ctx)} />
    </div>
  );
}
