import Link from 'next/link';
import { getCurrent } from '@/lib/auth';
import { listPrayers, groupedByCategory } from '@/lib/prayers';

export const dynamic = 'force-dynamic';

export default async function Prayers({ searchParams }) {
  const { parish } = await getCurrent();
  const term = (searchParams.q || '').trim().toLowerCase();
  let list = (await listPrayers(parish.id)).filter((p) => !['rosary-opening', 'fatima-prayer', 'rosary-closing-prayer'].includes(p.key) || term);
  if (term) list = list.filter((p) => p.title.toLowerCase().includes(term) || JSON.stringify(p.body).toLowerCase().includes(term));
  return (
    <div className="page">
      <h1>Prayers</h1>
      <form><input name="q" defaultValue={searchParams.q || ''} placeholder="Search prayers…" /></form>
      {groupedByCategory(list).map((c) => (
        <div key={c.key}>
          <div className="section-label">{c.label}</div>
          <div className="list">
            {c.key === 'rosary' && !term && <Link href="/app/rosary"><div className="grow"><b>Pray the Rosary (guided)</b></div><span className="chev">&rsaquo;</span></Link>}
            {c.items.map((p) => (
              <Link key={p.key} href={`/app/prayers/${p.key}`}>
                <div className="grow">{p.title}{p.parish_id && <> <span className="badge">Parish</span></>}</div>
                <span className="chev">&rsaquo;</span>
              </Link>
            ))}
          </div>
        </div>
      ))}
      {!list.length && <p className="muted">No prayers match &ldquo;{searchParams.q}&rdquo;.</p>}
    </div>
  );
}
