import Link from 'next/link';
import { BOOKS } from '@/lib/bible';

export default function BibleHome() {
  const section = (t, label) => (
    <>
      <div className="section-label">{label}</div>
      <div className="list">
        {BOOKS.filter((b) => b.testament === t).map((b) => (
          <Link key={b.code} href={`/app/bible/${b.code}/1${b.onlyIn ? `?t=${b.onlyIn}` : ''}`} style={b.extra ? { paddingLeft: 30 } : undefined}>
            <div className="grow">{b.extra ? <span className="small">{b.name}</span> : b.name}</div><span className="chev">&rsaquo;</span>
          </Link>
        ))}
      </div>
    </>
  );
  return (
    <div className="page">
      <h1>Holy Bible</h1>
      <form action="/app/bible/search"><input name="q" placeholder="Search the Bible, e.g. good shepherd" /></form>
      <p className="small muted" style={{ marginTop: 8 }}>World English Bible, British Edition (with the Catholic books) or the traditional Douay-Rheims. Both are public domain.</p>
      {section('OT', 'Old Testament')}
      {section('NT', 'New Testament')}
    </div>
  );
}
