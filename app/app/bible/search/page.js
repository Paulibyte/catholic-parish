import Link from 'next/link';
import { getCurrent } from '@/lib/auth';
import { search, TRANSLATIONS } from '@/lib/bible';
import { getPrefs } from '@/lib/prefs';

export const dynamic = 'force-dynamic';

export default async function BibleSearch({ searchParams }) {
  const ctx = await getCurrent();
  const tr = TRANSLATIONS[searchParams.t] ? searchParams.t : (await getPrefs(ctx.user.id)).bible_translation || 'web';
  const qy = String(searchParams.q || '').slice(0, 80);
  const res = qy ? search(qy, tr, 80) : [];
  const words = qy.toLowerCase().split(/\s+/).filter((w) => w.length > 1);
  const hl = (t) => {
    const re = new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
    return t.split(re).map((p, i) => (i % 2 ? <mark key={i}>{p}</mark> : p));
  };
  return (
    <div className="page">
      <h1>Search the Bible</h1>
      <form><input name="q" defaultValue={qy} placeholder="e.g. good shepherd" /><input type="hidden" name="t" value={tr} /></form>
      <p className="small muted">{qy ? `${res.length}${res.length === 80 ? '+' : ''} verses found in the ${TRANSLATIONS[tr].name}` : 'All the words you type must appear in the verse.'}</p>
      <div className="list">
        {res.map((r) => (
          <Link key={`${r.book}${r.c}:${r.v}`} href={`/app/bible/${r.book}/${r.c}?t=${tr}`} style={{ display: 'block' }}>
            <b>{r.name === 'Psalms' ? 'Psalm' : r.name} {r.c}:{r.v}</b>
            <div className="small" style={{ fontFamily: 'var(--serif)' }}>{hl(r.text)}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
