import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCurrent } from '@/lib/auth';
import { BOOK, BOOKS, bible, chaptersOf, TRANSLATIONS } from '@/lib/bible';
import { readerProps } from '@/lib/readerProps';
import Reader from '@/components/Reader';
import TranslationSwitch from '@/components/TranslationSwitch';

export const dynamic = 'force-dynamic';

export default async function Chapter({ params, searchParams }) {
  const ctx = await getCurrent();
  const rp = await readerProps(ctx);
  const tr = TRANSLATIONS[searchParams.t] ? searchParams.t : rp.prefs.bible_translation || 'web';
  const book = BOOK[params.book];
  const c = Number(params.chapter);
  if (!book) notFound();
  const chapters = chaptersOf(book.code, tr);
  const text = bible(tr)[book.code]?.[String(c)];
  if (!text) {
    if (chapters.length) return <div className="page"><p>{book.name} {c} is not in this translation.</p><Link href={`/app/bible/${book.code}/${chapters[0]}?t=${tr}`}>Go to chapter {chapters[0]}</Link></div>;
    notFound();
  }
  const verses = Object.entries(text).map(([v, t]) => ({ n: `${c}:${v}`, short: Number(v), text: t })).sort((a, b) => a.short - b.short);
  const blocks = [];
  for (let i = 0; i < verses.length; i += 4) { const chunk = verses.slice(i, i + 4); blocks.push({ t: 'scripture', verses: chunk, v: chunk.map((x) => x.text).join(' ') }); }
  const idx = BOOKS.findIndex((b) => b.code === book.code);
  const prev = chapters.includes(c - 1) ? `/app/bible/${book.code}/${c - 1}` : idx > 0 ? `/app/bible/${BOOKS[idx - 1].code}/${chaptersOf(BOOKS[idx - 1].code, tr).at(-1) || 1}` : null;
  const next = chapters.includes(c + 1) ? `/app/bible/${book.code}/${c + 1}` : idx < BOOKS.length - 1 ? `/app/bible/${BOOKS[idx + 1].code}/1` : null;
  const name = tr === 'dra' && book.code === 'PSA' ? 'Psalm' : book.name === 'Psalms' ? 'Psalm' : book.name;
  return (
    <div className="page">
      <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 8, flexWrap: 'wrap' }}>
        <Link className="btn ghost sm" href="/app/bible">Books</Link>
        <TranslationSwitch value={tr} />
      </div>
      <div className="chips" style={{ marginBottom: 10 }}>
        {chapters.length > 1 && chapters.map((n) => <Link key={n} href={`/app/bible/${book.code}/${n}?t=${tr}`} className={`chip ${n === c ? 'on' : ''}`} style={{ padding: '4px 10px' }}>{n}</Link>)}
      </div>
      <Reader key={`${book.code}${c}${tr}`} title={`${name} ${c}`} summary={TRANSLATIONS[tr].name + (tr === 'dra' && book.code === 'PSA' ? ' · Psalms numbered as in the Vulgate' : '')} blocks={blocks} latinAvailable={false} {...rp} songs={{}} />
      <div className="row-actions" style={{ justifyContent: 'space-between' }}>
        {prev ? <Link className="btn ghost" href={`${prev}?t=${tr}`}>&lsaquo; Previous</Link> : <span />}
        {next && <Link className="btn ghost" href={`${next}?t=${tr}`}>Next &rsaquo;</Link>}
      </div>
    </div>
  );
}
