import Link from 'next/link';
import { notFound } from 'next/navigation';
import { q, one } from '@/lib/db';
import { fileUrl } from '@/lib/storage';
import { naira, METHOD_LABEL } from '@/lib/giving';
import { projectPage } from '@/lib/projectAdmin';
import { totals, shapeProject } from '@/lib/projects';
import ProjectBar from '@/components/ProjectBar';
import ProjectEditor from '@/components/admin/ProjectEditor';

export const dynamic = 'force-dynamic';
const d = (t) => new Date(t).toLocaleDateString('en-NG', { dateStyle: 'medium', timeZone: 'Africa/Lagos' });

export default async function AdminProject({ params }) {
  const { parish, canEdit, canMoney } = await projectPage();
  const r = await one('SELECT *, ends_on::text AS ends_on FROM projects WHERE id = $1 AND parish_id = $2', [Number(params.id) || 0, parish.id]);
  if (!r) notFound();
  const p = shapeProject(r, (await totals([r.id]))[r.id]);
  const [updates, gifts, pledges, accounts] = await Promise.all([
    q('SELECT * FROM project_updates WHERE project_id = $1 ORDER BY created_at DESC', [r.id]),
    q(`SELECT id, receipt_no, donor_name, amount_kobo, method, anonymous, message, paid_at, status FROM gifts WHERE purpose = 'project' AND purpose_id = $1 AND status IN ('paid','reported') ORDER BY COALESCE(paid_at, created_at) DESC LIMIT 300`, [r.id]),
    q(`SELECT pl.*, pl.due_on::text AS due, COALESCE((SELECT SUM(g.amount_kobo) FROM gifts g WHERE g.purpose = 'project' AND g.purpose_id = pl.project_id AND g.user_id = pl.user_id AND g.status = 'paid' AND g.created_at >= pl.created_at - interval '1 day'), 0)::bigint AS paid
       FROM project_pledges pl WHERE pl.project_id = $1 AND pl.status <> 'cancelled' ORDER BY pl.status, pl.due_on NULLS LAST, pl.name`, [r.id]),
    q('SELECT id, bank_name, account_number FROM parish_accounts WHERE parish_id = $1 AND active ORDER BY id', [parish.id]),
  ]);
  return (
    <>
      <Link href="/admin/projects" className="small">&lsaquo; All projects</Link>
      <h1 style={{ marginBottom: 4 }}>{r.title} <span className={`badge ${r.status === 'active' ? '' : 'gray'}`}>{r.status}</span></h1>
      <div style={{ maxWidth: 560 }}><ProjectBar p={p} big /></div>
      <p className="small">{r.status !== 'draft' && <Link href={`/app/projects/${r.id}`}>See it as members see it</Link>} &middot; <a href={`/api/admin/projects/export?id=${r.id}`}>Download donations &amp; pledges (Excel CSV)</a></p>
      <ProjectEditor canEdit={canEdit} canMoney={canMoney} accounts={accounts}
        project={{ id: r.id, title: r.title, summary: r.summary || '', body: r.body || '', target: r.target_kobo ? Number(r.target_kobo) / 100 : '', ends_on: r.ends_on || '', status: r.status, account_id: r.account_id || '',
          allow_pledges: r.allow_pledges, show_donors: r.show_donors, show_amounts: r.show_amounts, sort_order: r.sort_order, announced: Boolean(r.announced_at),
          photos: r.photos.length ? r.photos : [r.cover_path].filter(Boolean), photoUrls: (r.photos.length ? r.photos : [r.cover_path].filter(Boolean)).map(fileUrl) }}
        updates={updates.map((u) => ({ id: u.id, title: u.title, body: u.body, pct: u.progress_pct, at: d(u.created_at), photos: u.photos.map(fileUrl) }))}
        gifts={gifts.map((g) => ({ id: g.id, receipt: g.receipt_no, name: g.donor_name, anonymous: g.anonymous, message: g.message, amount: naira(g.amount_kobo), method: METHOD_LABEL[g.method], at: g.paid_at ? d(g.paid_at) : 'awaiting confirmation', status: g.status }))}
        pledges={pledges.map((x) => ({ id: x.id, name: x.name, phone: x.phone, amount: naira(x.amount_kobo), paid: naira(Math.min(Number(x.paid), Number(x.amount_kobo))), due: x.due ? d(`${x.due}T12:00:00Z`) : '', overdue: x.status === 'open' && x.due && x.due < new Date(Date.now() + 3600e3).toISOString().slice(0, 10), status: x.status, office: !x.user_id }))} />
    </>
  );
}
