import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCurrent } from '@/lib/auth';
import { q, one } from '@/lib/db';
import { fileUrl } from '@/lib/storage';
import { naira } from '@/lib/giving';
import { payInfo } from '@/lib/payments';
import { totals, shapeProject } from '@/lib/projects';
import ProjectBar from '@/components/ProjectBar';
import ProjectSupport from '@/components/ProjectSupport';

export const dynamic = 'force-dynamic';
const day = (d) => new Date(d).toLocaleDateString('en-NG', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Lagos' });

export default async function Project({ params }) {
  const { user, parish } = await getCurrent();
  const r = await one(`SELECT *, ends_on::text AS ends_on FROM projects WHERE id = $1 AND parish_id = $2 AND status <> 'draft'`, [Number(params.id) || 0, parish.id]);
  if (!r) notFound();
  const p = shapeProject(r, (await totals([r.id]))[r.id]);
  const updates = await q('SELECT * FROM project_updates WHERE project_id = $1 ORDER BY created_at DESC', [r.id]);
  const donors = r.show_donors ? await q(`SELECT CASE WHEN bool_or(anonymous) AND bool_and(anonymous) THEN NULL ELSE max(donor_name) END AS name, SUM(amount_kobo)::bigint AS total, max(message) AS message, max(paid_at) AS last
    FROM gifts WHERE purpose = 'project' AND purpose_id = $1 AND status = 'paid' GROUP BY COALESCE(user_id::text, donor_name), anonymous ORDER BY last DESC LIMIT 100`, [r.id]) : [];
  const mine = await one(`SELECT COALESCE(SUM(amount_kobo), 0)::bigint AS total FROM gifts WHERE purpose = 'project' AND purpose_id = $1 AND user_id = $2 AND status = 'paid'`, [r.id, user.id]);
  const pl = await one(`SELECT id, amount_kobo, due_on::text AS due, created_at FROM project_pledges WHERE project_id = $1 AND user_id = $2 AND status = 'open'`, [r.id, user.id]);
  const plPaid = pl ? Number((await one(`SELECT COALESCE(SUM(amount_kobo), 0)::bigint AS s FROM gifts WHERE purpose = 'project' AND purpose_id = $1 AND user_id = $2 AND status = 'paid' AND created_at >= $3::timestamptz - interval '1 day'`, [r.id, user.id, pl.created_at])).s) : 0;
  const photos = (r.photos.length ? r.photos : [r.cover_path].filter(Boolean)).map(fileUrl);
  const pay = await payInfo(parish, r.account_id || 'main');
  return (
    <div className="page">
      <Link href="/app/projects" className="small">&lsaquo; All projects</Link>
      {photos.length > 0 && <div className="shop-photos">{photos.map((u) => <img key={u} src={u} alt="" />)}</div>}
      <h1 style={{ marginBottom: 4 }}>{p.title}</h1>
      {p.status === 'completed' && <p className="okmsg">Completed {r.completed_at ? day(r.completed_at) : ''}. Thank you to everyone who gave!</p>}
      {p.status === 'paused' && <p className="small muted">Donations to this project are paused for now.</p>}
      <ProjectBar p={p} big />
      {p.endsOn && p.status === 'active' && <p className="small muted">Target date: {day(`${p.endsOn}T12:00:00Z`)}</p>}
      {Number(mine.total) > 0 && <p className="small">{'\u{1F64F}'} You have given <b>{naira(mine.total)}</b> to this project. Thank you!</p>}
      {p.status === 'active' && <ProjectSupport projectId={r.id} pay={pay} email={user.email || ''} allowPledges={r.allow_pledges}
        myPledge={pl ? { id: pl.id, amount: Number(pl.amount_kobo) / 100, due: pl.due, dueLabel: pl.due ? day(`${pl.due}T12:00:00Z`) : null, paid: plPaid / 100 } : null} />}
      {r.body && <><div className="section-label">About the project</div><div style={{ whiteSpace: 'pre-wrap' }}>{r.body}</div></>}
      {updates.length > 0 && <><div className="section-label">Progress</div>
        <ol className="steps">{updates.map((u) => (
          <li key={u.id} className="done">
            <b>{u.title}</b> <span className="small muted">{day(u.created_at)}{u.progress_pct !== null ? ` \u00B7 ${u.progress_pct}% done` : ''}</span>
            {u.body && <div style={{ whiteSpace: 'pre-wrap', color: 'var(--ink)' }}>{u.body}</div>}
            {u.photos.length > 0 && <div className="upd-photos">{u.photos.map((ph) => <a key={ph} href={fileUrl(ph)} target="_blank" rel="noreferrer"><img src={fileUrl(ph)} alt="" /></a>)}</div>}
          </li>
        ))}</ol></>}
      {r.show_donors && donors.length > 0 && <><div className="section-label">Honour roll</div>
        <div className="list">{donors.map((d, i) => (
          <div className="row" key={i}><div className="grow"><b>{d.name || 'A well-wisher'}</b>{d.message && d.name && <div className="small muted">&ldquo;{d.message}&rdquo;</div>}</div>{r.show_amounts && d.name && <span className="small">{naira(d.total)}</span>}</div>
        ))}</div></>}
    </div>
  );
}
