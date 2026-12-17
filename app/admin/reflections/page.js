import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getCurrent } from '@/lib/auth';
import { q } from '@/lib/db';
import { prettyDate, todayISO } from '@/lib/liturgy/today';

export const dynamic = 'force-dynamic';

export default async function AdminReflections() {
  const ctx = await getCurrent();
  if (!['admin', 'priest'].includes(ctx.role) && !ctx.user.is_super_admin) redirect(ctx.role === 'finance' ? '/admin/giving' : ctx.role === 'catechist' ? '/admin/chat' : ctx.role === 'shop' ? '/admin/shop' : '/app');
  const rows = await q(`SELECT id, to_char(day, 'YYYY-MM-DD') AS day, title, status, author_name, audio_path IS NOT NULL AS has_audio
                        FROM reflections WHERE parish_id = $1 ORDER BY day DESC, id DESC LIMIT 200`, [ctx.parish.id]);
  const today = todayISO();
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center' }}><h1 style={{ flex: 1 }}>Daily reflections</h1><Link className="btn sm" href="/admin/reflections/edit">+ New reflection</Link></div>
      <p className="muted small">Write a reflection for any day; it appears on members&rsquo; home page that day. Members can listen with the app voice, or you can upload your own recording.</p>
      <div className="list">
        {rows.map((r) => (
          <Link key={r.id} href={`/admin/reflections/edit?id=${r.id}`}>
            <div className="grow"><b>{r.title}</b> {r.status === 'draft' && <span className="badge gray">Draft</span>} {r.day > today && <span className="badge">Scheduled</span>} {r.has_audio && <span className="badge">Audio</span>}
              <div className="muted small">{prettyDate(r.day)}{r.author_name ? ` · ${r.author_name}` : ''}</div></div>
            <span className="chev">&rsaquo;</span>
          </Link>
        ))}
        {!rows.length && <div className="row muted">No reflections yet.</div>}
      </div>
    </div>
  );
}
