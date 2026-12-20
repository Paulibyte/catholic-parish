import Link from 'next/link';
import { getCurrent } from '@/lib/auth';
import { q } from '@/lib/db';
import { totals, shapeProject } from '@/lib/projects';
import ProjectBar from '@/components/ProjectBar';

export const dynamic = 'force-dynamic';
export default async function Projects() {
  const { parish } = await getCurrent();
  const rows = await q(`SELECT *, ends_on::text AS ends_on FROM projects WHERE parish_id = $1 AND status IN ('active','paused','completed') ORDER BY CASE status WHEN 'active' THEN 0 WHEN 'paused' THEN 1 ELSE 2 END, sort_order, created_at DESC`, [parish.id]);
  const t = await totals(rows.map((r) => r.id));
  const ps = rows.map((r) => shapeProject(r, t[r.id]));
  const current = ps.filter((p) => p.status !== 'completed'), done = ps.filter((p) => p.status === 'completed');
  const card = (p) => (
    <Link key={p.id} href={`/app/projects/${p.id}`} className="proj-card">
      {p.cover ? <img src={p.cover} alt="" /> : <div className="ph">{'\u26EA'}</div>}
      <div className="body">
        <b>{p.title}</b> {p.status === 'paused' && <span className="badge gray">Paused</span>}{p.status === 'completed' && <span className="badge">Completed</span>}
        {p.summary && <div className="small muted" style={{ margin: '2px 0 8px' }}>{p.summary}</div>}
        <ProjectBar p={p} />
      </div>
    </Link>
  );
  return (
    <div className="page">
      <h1>Parish Projects</h1>
      <p className="muted small" style={{ marginTop: -6 }}>&ldquo;Unless the Lord builds the house, those who build it labour in vain.&rdquo; Psalm 127:1</p>
      {current.length ? current.map(card) : <p className="muted">No appeal is running at the moment.</p>}
      {done.length > 0 && <><div className="section-label">Completed &mdash; thank you!</div>{done.map(card)}</>}
    </div>
  );
}
