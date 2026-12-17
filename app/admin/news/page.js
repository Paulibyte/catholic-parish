import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getCurrent } from '@/lib/auth';
import { q } from '@/lib/db';
import { KIND_LABEL, when } from '@/lib/posts';

export const dynamic = 'force-dynamic';

export default async function AdminNews() {
  const ctx = await getCurrent();
  if (!['admin', 'priest'].includes(ctx.role) && !ctx.user.is_super_admin) redirect(ctx.role === 'finance' ? '/admin/giving' : ctx.role === 'catechist' ? '/admin/chat' : ctx.role === 'shop' ? '/admin/shop' : '/app');
  const rows = await q(`SELECT id, kind, title, status, pinned, publish_at, expires_at, notify, notified_at,
      (publish_at > now()) AS scheduled, (expires_at IS NOT NULL AND expires_at <= now()) AS expired
    FROM posts WHERE parish_id = $1 ORDER BY publish_at DESC LIMIT 200`, [ctx.parish.id]);
  const devices = (await q('SELECT COUNT(DISTINCT user_id)::int AS n FROM push_devices WHERE parish_id = $1', [ctx.parish.id]))[0].n;
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center' }}><h1 style={{ flex: 1 }}>News &amp; announcements</h1><Link className="btn sm" href="/admin/news/edit">+ New post</Link></div>
      <p className="muted small">Posts appear on members&rsquo; home page and in the bell. {devices} member{devices === 1 ? '' : 's'} also get{devices === 1 ? 's' : ''} phone notifications.</p>
      <div className="list">
        {rows.map((r) => (
          <Link key={r.id} href={`/admin/news/edit?id=${r.id}`}>
            <div className="grow"><b>{r.pinned && '\u{1F4CC} '}{r.title}</b>{' '}
              {r.status === 'draft' && <span className="badge gray">Draft</span>}
              {r.status === 'published' && r.scheduled && <span className="badge">Scheduled</span>}
              {r.expired && <span className="badge gray">Expired</span>}
              <div className="muted small">{KIND_LABEL[r.kind]} &middot; {when(r.publish_at)}{r.notify && r.notified_at ? ' · notified' : ''}</div></div>
            <span className="chev">&rsaquo;</span>
          </Link>
        ))}
        {!rows.length && <div className="row muted">Nothing posted yet.</div>}
      </div>
    </div>
  );
}
