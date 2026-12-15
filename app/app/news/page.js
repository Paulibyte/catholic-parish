import Link from 'next/link';
import { getCurrent } from '@/lib/auth';
import { feed, KIND_LABEL, when } from '@/lib/posts';
import { fileUrl } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export default async function News({ searchParams }) {
  const ctx = await getCurrent();
  const kind = KIND_LABEL[searchParams.kind] ? searchParams.kind : null;
  const posts = await feed(ctx.parish.id, { kind });
  return (
    <div className="page">
      <h1>News &amp; Announcements</h1>
      <div className="chips" style={{ marginBottom: 12 }}>
        <Link className={`chip ${!kind ? 'on' : ''}`} href="/app/news">All</Link>
        {Object.entries(KIND_LABEL).map(([k, l]) => <Link key={k} className={`chip ${kind === k ? 'on' : ''}`} href={`/app/news?kind=${k}`}>{l}s</Link>)}
      </div>
      {posts.map((p) => (
        <Link key={p.id} href={`/app/news/${p.id}`} className="card" style={{ display: 'block', color: 'var(--ink)', padding: 0, overflow: 'hidden' }}>
          {p.images[0] && <img src={fileUrl(p.images[0])} alt="" style={{ width: '100%', maxHeight: 220, objectFit: 'cover', display: 'block' }} />}
          <div style={{ padding: 14 }}>
            <div className="small muted">{p.pinned && '\u{1F4CC} '}{KIND_LABEL[p.kind]} &middot; {when(p.publish_at)}{p.pdf_path ? ' \u00B7 PDF' : ''}</div>
            <h3 style={{ margin: '4px 0' }}>{p.title}</h3>
            {p.body && <p className="small muted" style={{ margin: 0 }}>{p.body.slice(0, 160)}{p.body.length > 160 ? '\u2026' : ''}</p>}
          </div>
        </Link>
      ))}
      {!posts.length && <p className="muted">Nothing posted yet.</p>}
    </div>
  );
}
