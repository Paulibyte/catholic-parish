import Link from 'next/link';
import { getCurrent } from '@/lib/auth';
import { listPrayers, groupedByCategory } from '@/lib/prayers';

export const dynamic = 'force-dynamic';

export default async function Prayers({ searchParams }) {
  const { parish } = await getCurrent();
  const term = (searchParams.q || '').trim().toLowerCase();
  const latinOnly = searchParams.latin === '1';
  let list = (await listPrayers(parish.id)).filter((p) => !['rosary-opening', 'fatima-prayer', 'rosary-closing-prayer'].includes(p.key) || term);
  if (latinOnly) list = list.filter((p) => p.body_la);
  if (term) list = list.filter((p) => p.title.toLowerCase().includes(term) || JSON.stringify([p.body, p.body_la]).toLowerCase().includes(term));
  return (
    <div className="page">
      <h1>Prayers</h1>
      <form>{latinOnly && <input type="hidden" name="latin" value="1" />}<input name="q" defaultValue={searchParams.q || ''} placeholder="Search prayers (English or Latin)…" /></form>
      <div className="chips" style={{ marginTop: 10 }}>
        <Link className={`chip ${latinOnly ? '' : 'on'}`} href="/app/prayers">All prayers</Link>
        <Link className={`chip ${latinOnly ? 'on' : ''}`} href="/app/prayers?latin=1">Prayers in Latin</Link>
      </div>
      {groupedByCategory(list).map((c) => (
        <div key={c.key}>
          <div className="section-label">{c.label}</div>
          <div className="list">
            {c.key === 'rosary' && !term && !latinOnly && <Link href="/app/rosary"><div className="grow"><b>Pray the Rosary (guided)</b></div><span className="chev">&rsaquo;</span></Link>}
            {c.items.map((p) => (
              <Link key={p.key} href={`/app/prayers/${p.key}`}>
                <div className="grow">{p.title}{p.body_la && <> <span className="badge gray">Latin</span></>}{p.parish_id && <> <span className="badge">Parish</span></>}</div>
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
