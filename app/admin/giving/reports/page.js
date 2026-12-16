import Link from 'next/link';
import { q } from '@/lib/db';
import { financePage } from '@/lib/givingAdmin';
import { naira, METHOD_LABEL, currentPeriod, periodLabel } from '@/lib/giving';
import GivingTabs from '@/components/admin/GivingTabs';

export const dynamic = 'force-dynamic';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default async function Reports({ searchParams }) {
  const { parish } = await financePage();
  const thisYear = Number(currentPeriod('yearly'));
  const year = Number(searchParams?.year) || thisYear;
  const rows = await q(`SELECT fund_name, EXTRACT(MONTH FROM paid_at AT TIME ZONE 'Africa/Lagos')::int AS m, SUM(amount_kobo)::bigint AS total, COUNT(*)::int AS n
    FROM gifts WHERE parish_id = $1 AND status = 'paid' AND EXTRACT(YEAR FROM paid_at AT TIME ZONE 'Africa/Lagos') = $2 GROUP BY 1, 2`, [parish.id, year]);
  const byMethod = await q(`SELECT method, SUM(amount_kobo)::bigint AS total FROM gifts WHERE parish_id = $1 AND status = 'paid' AND EXTRACT(YEAR FROM paid_at AT TIME ZONE 'Africa/Lagos') = $2 GROUP BY 1 ORDER BY 2 DESC`, [parish.id, year]);
  const fundNames = [...new Set(rows.map((r) => r.fund_name))].sort();
  const cell = (f, m) => rows.filter((r) => r.fund_name === f && (m == null || r.m === m)).reduce((s, r) => s + Number(r.total), 0);
  const monthTotal = (m) => rows.filter((r) => r.m === m).reduce((s, r) => s + Number(r.total), 0);
  const grand = rows.reduce((s, r) => s + Number(r.total), 0);
  const lastMonth = year === thisYear ? Number(currentPeriod('monthly').slice(5)) : 12;
  const months = Array.from({ length: lastMonth }, (_, i) => i + 1);

  // Yearly dues (AMC): who has paid and who has not, for this year.
  const dues = await q(`SELECT id, name, amount_kobo FROM giving_funds WHERE parish_id = $1 AND kind = 'yearly' AND active ORDER BY sort_order, id`, [parish.id]);
  const status = [];
  for (const f of dues) {
    const list = await q(`SELECT u.id, u.name, u.phone, COALESCE(SUM(g.amount_kobo), 0)::bigint AS paid FROM memberships m JOIN users u ON u.id = m.user_id
      LEFT JOIN gifts g ON g.user_id = u.id AND g.fund_id = $2 AND g.period = $3 AND g.status = 'paid'
      WHERE m.parish_id = $1 AND m.status = 'active' GROUP BY u.id ORDER BY u.name`, [parish.id, f.id, String(year)]);
    const due = Number(f.amount_kobo) || 0;
    const ok = (p) => (due ? Number(p) >= due : Number(p) > 0);
    const offApp = await q(`SELECT donor_name, SUM(amount_kobo)::bigint AS paid FROM gifts WHERE parish_id = $1 AND fund_id = $2 AND period = $3 AND status = 'paid' AND user_id IS NULL GROUP BY 1 ORDER BY 1`, [parish.id, f.id, String(year)]);
    status.push({ f, due, paid: list.filter((x) => ok(x.paid)), unpaid: list.filter((x) => !ok(x.paid)), offApp });
  }
  const years = [thisYear, thisYear - 1, thisYear - 2];

  return (
    <>
      <h1>Giving reports</h1>
      <GivingTabs active="/admin/giving/reports" />
      <div className="chips no-print" style={{ marginBottom: 12 }}>
        {years.map((y) => <Link key={y} href={`/admin/giving/reports?year=${y}`} className={`chip ${y === year ? 'on' : ''}`}>{y}</Link>)}
        <a className="chip" href={`/api/admin/giving/export?from=${year}-01-01&to=${year}-12-31`}>{'\u2B07'} Download {year} (Excel CSV)</a>
      </div>

      <div className="stat-row">
        <div className="tile"><div className="muted small">Total received {year}</div><div className="n">{naira(grand)}</div></div>
        {byMethod.map((b) => <div key={b.method} className="tile"><div className="muted small">{METHOD_LABEL[b.method]}</div><div className="n">{naira(b.total)}</div></div>)}
      </div>

      <h2>By fund and month</h2>
      <div className="card" style={{ padding: 8, overflowX: 'auto' }}>
        {fundNames.length ? (
          <table className="tbl" style={{ minWidth: 520 }}>
            <thead><tr><th>Month</th>{fundNames.map((f) => <th key={f}>{f}</th>)}<th>Total</th></tr></thead>
            <tbody>
              {months.map((m) => <tr key={m}><td>{MONTHS[m - 1]}</td>{fundNames.map((f) => <td key={f}>{cell(f, m) ? naira(cell(f, m)) : '\u2013'}</td>)}<td><b>{monthTotal(m) ? naira(monthTotal(m)) : '\u2013'}</b></td></tr>)}
              <tr><td><b>Total</b></td>{fundNames.map((f) => <td key={f}><b>{naira(cell(f))}</b></td>)}<td><b>{naira(grand)}</b></td></tr>
            </tbody>
          </table>
        ) : <p className="muted small" style={{ padding: 8 }}>Nothing received in {year} yet.</p>}
      </div>

      {status.map(({ f, due, paid, unpaid, offApp }) => (
        <div key={f.id}>
          <h2>{f.name} {year}{due ? ` \u00B7 ${naira(due)}` : ''}</h2>
          <p className="small muted">{paid.length} of {paid.length + unpaid.length} app members have paid{offApp.length ? `, plus ${offApp.length} recorded at the office without an app account` : ''}.</p>
          <div className="grid2">
            <div className="card" style={{ padding: 10 }}>
              <b className="small">Not yet paid ({unpaid.length})</b>
              <table className="tbl"><tbody>{unpaid.map((u) => <tr key={u.id}><td>{u.name}<div className="muted small">{u.phone}</div></td><td className="small">{Number(u.paid) ? `${naira(u.paid)} part` : ''}</td></tr>)}</tbody></table>
            </div>
            <div className="card" style={{ padding: 10 }}>
              <b className="small">Paid ({paid.length + offApp.length})</b>
              <table className="tbl"><tbody>
                {paid.map((u) => <tr key={u.id}><td>{u.name}</td><td className="small">{naira(u.paid)}</td></tr>)}
                {offApp.map((u) => <tr key={u.donor_name}><td>{u.donor_name} <span className="badge gray">office</span></td><td className="small">{naira(u.paid)}</td></tr>)}
              </tbody></table>
            </div>
          </div>
        </div>
      ))}
    </>
  );
}
