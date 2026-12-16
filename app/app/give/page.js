import Link from 'next/link';
import { getCurrent } from '@/lib/auth';
import { q } from '@/lib/db';
import { ensureFunds, funds as listFunds, accounts, parishPaystack, naira, periodLabel, STATUS_LABEL, METHOD_LABEL, currentPeriod } from '@/lib/giving';
import GiveForm from '@/components/GiveForm';

export const dynamic = 'force-dynamic';

export default async function Give({ searchParams }) {
  const { user, parish } = await getCurrent();
  await ensureFunds(parish.id);
  const [funds, accs, ps] = await Promise.all([listFunds(parish.id), accounts(parish.id), parishPaystack(parish.id)]);
  const year = currentPeriod('yearly'), month = currentPeriod('monthly');
  const mine = await q(`SELECT id, fund_id, fund_name, period, amount_kobo, method, status, receipt_no, reject_reason, COALESCE(paid_at, created_at) AS at
    FROM gifts WHERE user_id = $1 AND parish_id = $2 AND NOT (method = 'paystack' AND status IN ('pending','failed')) ORDER BY COALESCE(paid_at, created_at) DESC LIMIT 30`, [user.id, parish.id]);
  const paid = (fundId, period) => mine.filter((g) => g.fund_id === fundId && g.period === period && g.status === 'paid').reduce((s, g) => s + Number(g.amount_kobo), 0);
  const status = funds.filter((f) => f.kind !== 'free').map((f) => {
    const period = f.kind === 'yearly' ? year : month;
    const got = paid(f.id, period);
    const due = f.amount_kobo ? Number(f.amount_kobo) : null;
    return { f, period, got, due, done: due ? got >= due : got > 0 };
  });
  const first = accs[0] ? { name: accs[0].bank_name, number: accs[0].account_number, account: accs[0].account_name } : null;
  const total = mine.filter((g) => g.status === 'paid' && String(g.at.toISOString?.() || g.at).startsWith(year)).reduce((s, g) => s + Number(g.amount_kobo), 0);

  return (
    <div className="page">
      <h1>Tithe &amp; Giving</h1>
      <p className="muted" style={{ marginTop: -6 }}>&ldquo;Each one must give as he has decided in his heart, not reluctantly or under compulsion, for God loves a cheerful giver.&rdquo; <span className="small">2 Cor 9:7</span></p>

      {status.length > 0 && <div className="grid2" style={{ marginBottom: 14 }}>
        {status.map(({ f, period, got, due, done }) => (
          <div key={f.id} className="tile">
            <div className="muted small">{f.name} &middot; {periodLabel(f, period)}</div>
            <div className="n" style={{ fontSize: '1.15rem', margin: '4px 0' }}>{done ? '✓ Paid' : got ? `${naira(got)} paid` : 'Not yet paid'}</div>
            {due && !done && <div className="small muted">{got ? `${naira(due - got)} left of ${naira(due)}` : `Amount: ${naira(due)}`}</div>}
            {due && done && <div className="small muted">{naira(got)}</div>}
          </div>
        ))}
      </div>}

      <GiveForm funds={funds.map((f) => ({ id: f.id, name: f.name, kind: f.kind, description: f.description, amount_kobo: f.amount_kobo ? Number(f.amount_kobo) : null, bank_name: f.bank_name, account_number: f.account_number, account_name: f.account_name }))}
        paystack={ps.enabled} generalAccount={first} email={user.email || ''} now={month} initialFund={Number(searchParams?.fund) || null} />

      <div className="section-label">My giving {total > 0 && <>&middot; {naira(total)} in {year}</>}</div>
      {mine.length ? (
        <div className="list">
          {mine.map((g) => {
            const row = (
              <>
                <div className="grow">
                  <b>{naira(g.amount_kobo)}</b> <span className="small">{g.fund_name}{g.period ? ` · ${periodLabel(null, g.period)}` : ''}</span>
                  <div className="muted small">{new Date(g.at).toLocaleDateString('en-NG', { dateStyle: 'medium', timeZone: 'Africa/Lagos' })} &middot; {METHOD_LABEL[g.method]}{g.receipt_no ? ` · ${g.receipt_no}` : ''}</div>
                  {g.status === 'rejected' && <div className="small err" style={{ margin: '4px 0 0' }}>{g.reject_reason}</div>}
                </div>
                <span className={`badge ${g.status === 'paid' ? '' : g.status === 'reported' ? 'warn' : 'gray'}`}>{g.status === 'paid' ? 'Receipt' : STATUS_LABEL[g.status]}</span>
              </>
            );
            return g.status === 'paid'
              ? <Link key={g.id} href={`/app/give/receipt/${g.id}`}>{row}</Link>
              : <div key={g.id} className="row">{row}</div>;
          })}
        </div>
      ) : <p className="muted small">Your payments and receipts will appear here, including ones recorded at the parish office.</p>}
    </div>
  );
}
