import { notFound } from 'next/navigation';
import { getCurrent } from '@/lib/auth';
import { prayerMap, expandBlocks, hasLatin } from '@/lib/prayers';
import { buildRosary } from '@/lib/rosary';
import { readerProps } from '@/lib/readerProps';
import { todaysMysteryKey } from '@/lib/liturgy';
import { MYSTERIES, MYSTERY_ORDER } from '@/lib/content/prayers.js';
import Reader from '@/components/Reader';

export const dynamic = 'force-dynamic';

export default async function RosaryPage({ params }) {
  const set = params.set === 'today' ? todaysMysteryKey() : params.set;
  const sets = set === 'complete' ? MYSTERY_ORDER : MYSTERIES[set] ? [set] : null;
  if (!sets) notFound();
  const ctx = await getCurrent();
  const [map, rp] = await Promise.all([prayerMap(ctx.parish.id), readerProps(ctx)]);
  const blocks = expandBlocks(buildRosary(sets, rp.prefs.rosary_extras), map);
  const title = set === 'complete' ? 'The Complete Rosary' : `The Rosary: ${MYSTERIES[set].label}`;
  return (
    <div className="page">
      <Reader title={title} summary={set === 'complete' ? 'Joyful, Luminous, Sorrowful and Glorious Mysteries — 20 decades.' : null}
        blocks={blocks} latinAvailable={hasLatin(blocks)} {...rp} />
    </div>
  );
}
