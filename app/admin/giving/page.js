import Link from 'next/link';
import { q, one } from '@/lib/db';
import { fileUrl } from '@/lib/storage';
import { financePage } from '@/lib/givingAdmin';
import { ensureFunds, naira, periodLabel, METHOD_LABEL, STATUS_LABEL } from '@/lib/giving';
import GivingTabs from '@/components/admin/GivingTabs';
import GivingQueue from '@/components/admin/GivingQueue';

export const dynamic = 'force-dynamic';
const when = (d) => new Date(d).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Lagos' });

export default async function GivingHome() {
  const { parish } = await financePage();
  await ensureFunds(parish.id);
  const sums = await one(`SELECT
      COALESCE(SUM(amount_kobo) FILTER (WHERE (paid_at AT TIME ZONE 'Africa/Lagos')::date = (now() AT TIME ZONE 'Africa/Lagos')::date), 0)::bigint AS today,
      COALESCE(SUM(amount_kobo) FILTER (WHERE date_trunc('month', paid_at AT TIME ZONE 'Africa/Lagos') = date_trunc('month', now() AT TIME ZONE 'Africa/Lagos')), 0)::bigint AS month,
      COALESCE(SUM(amount_kobo) FILTER (WHERE date_trunc('year', paid_at AT TIME ZONE 'Africa/Lagos') = date_trunc('year', now() AT TIME ZONE 'Africa/Lagos')), 0)::bigint AS year
    FROM gifts WHERE parish_id = $1 AND status = 'paid'`, [parish.id]);
  const queue = await q(`SELECT g.*, u.email FROM gifts g LEFT JOIN users u ON u.id = g.user_id
    WHERE g.parish_id = $1 AND g.status = 'reported' ORDER BY g.created_at`, [parish.id]);
  const recent = await q(`SELECT * FROM gifts WHERE parish_id = $1 AND (status IN ('paid','rejected') OR (method = 'paystack' AND status = 'pending' AND created_at > now() - interval '3 days'))
    ORDER BY COALESCE(paid_at, created_at) DESC LIMIT 40`, [parish.id]);
  const shape = (g) => ({ id: g.id, donor: g.donor_name, phone: g.donor_phone, fund: g.fund_name + (g.period ? ` · ${periodLabel(null, g.period)}` : ''), amount: naira(g.amount_kobo),
    method: METHOD_LABEL[g.method], rawMethod: g.method, status: g.status, statusLabel: STATUS_LABEL[g.status], note: g.note, receipt: g.receipt_no, reason: g.reject_reason,
    proof: fileUrl(g.proof_path), proofPdf: (g.proof_path || '').endsWith('.pdf'), at: when(g.paid_at || g.created_at) });

  return (
    <>
      <h1>Giving</h1>
      <GivingTabs active="/admin/giving" />
      <div className="stat-row">
        <div className="tile"><div className="muted small">Today</div><div className="n">{naira(sums.today)}</div></div>
        <div className="tile"><div className="muted small">This month</div><div className="n">{naira(sums.month)}</div></div>
        <div className="tile"><div className="muted small">This year</div><div className="n">{naira(sums.year)}</div></div>
      </div>
      {!parish.paystack_enabled && <p className="small muted">Online (Paystack) giving is off for this parish. {''}<Link href="/admin/giving/setup">Set it up</Link> or members can still pay by transfer.</p>}
      <GivingQueue queue={queue.map(shape)} recent={recent.map(shape)} />
    </>
  );
}
