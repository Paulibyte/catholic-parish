import Link from 'next/link';
import { q } from '@/lib/db';
import { projectPage } from '@/lib/projectAdmin';
import { totals, shapeProject } from '@/lib/projects';
import ProjectBar from '@/components/ProjectBar';
import NewProjectButton from '@/components/admin/NewProjectButton';

export const dynamic = 'force-dynamic';
export default async function AdminProjects() {
  const { parish, canEdit } = await projectPage();
  const rows = await q(`SELECT *, ends_on::text AS ends_on FROM projects WHERE parish_id = $1 ORDER BY CASE status WHEN 'active' THEN 0 WHEN 'draft' THEN 1 WHEN 'paused' THEN 2 ELSE 3 END, sort_order, created_at DESC`, [parish.id]);
  const t = await totals(rows.map((r) => r.id));
  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><h1 style={{ flex: 1 }}>Projects &amp; appeals</h1>{canEdit && <NewProjectButton />}</div>
      {rows.length ? <div className="grid2">{rows.map((r) => { const p = shapeProject(r, t[r.id]); return (
        <Link key={r.id} href={`/admin/projects/${r.id}`} className="card" style={{ color: 'inherit', textDecoration: 'none', display: 'block' }}>
          <b>{r.title}</b> <span className={`badge ${r.status === 'active' ? '' : 'gray'}`}>{r.status}</span>
          <div style={{ marginTop: 8 }}><ProjectBar p={p} /></div>
        </Link>); })}</div>
        : <p className="muted">No projects yet.{canEdit ? ' Start one for a building, renovation, vehicle, or outreach appeal.' : ''}</p>}
    </>
  );
}
