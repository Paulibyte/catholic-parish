import { q, one } from '@/lib/db';
import { requireMember } from '@/lib/auth';
import { PROJECT_STAFF } from '@/lib/projects';
import { METHOD_LABEL } from '@/lib/giving';

export const dynamic = 'force-dynamic';
const cell = (v) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export async function GET(req) {
  const { ctx, error } = await requireMember({ roles: PROJECT_STAFF });
  if (error) return error;
  const p = await one('SELECT id, title FROM projects WHERE id = $1 AND parish_id = $2', [Number(new URL(req.url).searchParams.get('id')) || 0, ctx.parish.id]);
  if (!p) return new Response('Not found', { status: 404 });
  const gifts = await q(`SELECT receipt_no, to_char(paid_at AT TIME ZONE 'Africa/Lagos', 'YYYY-MM-DD') AS d, donor_name, donor_phone, amount_kobo, method, anonymous, message FROM gifts WHERE purpose = 'project' AND purpose_id = $1 AND status = 'paid' ORDER BY paid_at`, [p.id]);
  const pledges = await q(`SELECT name, phone, amount_kobo, due_on::text AS due, status FROM project_pledges WHERE project_id = $1 AND status <> 'cancelled' ORDER BY name`, [p.id]);
  const lines = ['DONATIONS', 'Receipt,Date,Name,Phone,Amount (NGN),Method,Anonymous,Message',
    ...gifts.map((g) => [g.receipt_no, g.d, g.donor_name, g.donor_phone, (Number(g.amount_kobo) / 100).toFixed(2), METHOD_LABEL[g.method], g.anonymous ? 'yes' : '', g.message].map(cell).join(',')),
    '', 'PLEDGES', 'Name,Phone,Amount (NGN),Due,Status', ...pledges.map((x) => [x.name, x.phone, (Number(x.amount_kobo) / 100).toFixed(2), x.due, x.status].map(cell).join(','))];
  const safe = p.title.replace(/[^A-Za-z0-9]+/g, '-').slice(0, 40);
  return new Response('\uFEFF' + lines.join('\r\n'), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="project-${safe}.csv"` } });
}
