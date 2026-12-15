import Link from 'next/link';
import { getCurrent } from '@/lib/auth';
import { q } from '@/lib/db';
import { prettyDate } from '@/lib/liturgy/today';

export const dynamic = 'force-dynamic';

export default async function Reflections() {
  const ctx = await getCurrent();
  const rows = await q(
    `SELECT id, to_char(day, 'YYYY-MM-DD') AS day, title, scripture, author_name, audio_path IS NOT NULL AS has_audio
     FROM reflections WHERE parish_id = $1 AND status = 'published' AND day <= (now() AT TIME ZONE 'Africa/Lagos')::date
     ORDER BY day DESC, id DESC LIMIT 100`, [ctx.parish.id]);
  return (
    <div className="page">
      <h1>Reflections</h1>
      <p className="muted small">Daily reflections from our priests.</p>
      <div className="list">
        {rows.map((r) => (
          <Link key={r.id} href={`/app/reflections/${r.id}`}>
            <div className="grow"><b>{r.title}</b>{r.has_audio && <> <span className="badge">Audio</span></>}
              <div className="muted small">{prettyDate(r.day)}{r.author_name ? ` · ${r.author_name}` : ''}{r.scripture ? ` · ${r.scripture}` : ''}</div></div>
            <span className="chev">&rsaquo;</span>
          </Link>
        ))}
        {!rows.length && <div className="row muted">No reflections yet.</div>}
      </div>
    </div>
  );
}
