import { requireSuperPage } from '@/lib/auth';
import { q, one } from '@/lib/db';
import { getSetting } from '@/lib/settings';
import { decrypt, mask } from '@/lib/secret';
import { naira } from '@/lib/paystack';
import SupportSettings from '@/components/admin/SupportSettings';

export const dynamic = 'force-dynamic';

export default async function SuperSupport() {
  await requireSuperPage();
  const [support, ps, rows, totals] = await Promise.all([
    getSetting('support'), getSetting('paystack'),
    q(`SELECT d.id, d.amount_kobo, d.method, d.status, d.reference, d.donor_name, d.note, d.created_at, p.name AS parish
       FROM donations d LEFT JOIN parishes p ON p.id = d.parish_id
       WHERE d.status <> 'pending' OR d.created_at > now() - interval '2 days'
       ORDER BY (d.status = 'reported') DESC, d.created_at DESC LIMIT 200`),
    one(`SELECT COALESCE(SUM(amount_kobo) FILTER (WHERE status IN ('success','confirmed')), 0) AS total,
                COALESCE(SUM(amount_kobo) FILTER (WHERE status IN ('success','confirmed') AND created_at > date_trunc('month', now())), 0) AS month,
                COUNT(*) FILTER (WHERE status = 'reported') AS awaiting FROM donations`),
  ]);
  const secret = ps.secret_enc ? decrypt(ps.secret_enc) : null;
  return (
    <SupportSettings
      support={support}
      paystack={{ public_key: ps.public_key, secret_masked: mask(secret), mode: secret ? (secret.startsWith('sk_live') ? 'Live' : 'Test') : null, broken: Boolean(ps.secret_enc && !secret) }}
      totals={{ total: naira(totals.total), month: naira(totals.month), awaiting: Number(totals.awaiting) }}
      donations={rows.map((r) => ({ ...r, amount: naira(r.amount_kobo), amount_kobo: undefined, created_at: new Date(r.created_at).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Lagos' }) }))}
    />
  );
}
