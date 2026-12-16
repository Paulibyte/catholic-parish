import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCurrent } from '@/lib/auth';
import { one } from '@/lib/db';
import { fileUrl } from '@/lib/storage';
import { naira, periodLabel, amountInWords, METHOD_LABEL, FINANCE_ROLES } from '@/lib/giving';
import PrintButton from '@/components/PrintButton';

export const dynamic = 'force-dynamic';

export default async function Receipt({ params }) {
  const { user, parish, role } = await getCurrent();
  const g = await one(`SELECT g.*, c.name AS confirmed_name, r.name AS recorded_name FROM gifts g
    LEFT JOIN users c ON c.id = g.confirmed_by LEFT JOIN users r ON r.id = g.recorded_by
    WHERE g.id = $1 AND g.parish_id = $2 AND g.status = 'paid'`, [Number(params.id) || 0, parish.id]);
  if (!g || (g.user_id !== user.id && !FINANCE_ROLES.includes(role) && !user.is_super_admin)) notFound();
  const logo = fileUrl(parish.logo_path);
  const date = new Date(g.paid_at).toLocaleString('en-NG', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Africa/Lagos' });
  const by = g.confirmed_name || g.recorded_name;
  return (
    <div className="page">
      <div className="no-print row-actions" style={{ marginTop: 0, marginBottom: 12 }}>
        <Link className="btn ghost sm" href={g.user_id === user.id ? '/app/give' : '/admin/giving'}>&lsaquo; Back</Link>
        <PrintButton />
      </div>
      <div className="card receipt">
        <div className="r-head">
          {logo ? <img src={logo} alt="" /> : <div className="r-cross">{'✝'}</div>}
          <div>
            <div className="r-parish">{parish.name}</div>
            {parish.diocese && <div className="small muted">{parish.diocese}</div>}
            {parish.address && <div className="small muted">{parish.address}</div>}
          </div>
        </div>
        <div className="r-title">OFFICIAL RECEIPT</div>
        <table className="r-tbl"><tbody>
          <tr><th>Receipt No.</th><td><b>{g.receipt_no}</b></td></tr>
          <tr><th>Date</th><td>{date}</td></tr>
          <tr><th>Received from</th><td>{g.donor_name}{g.donor_phone ? ` (${g.donor_phone})` : ''}</td></tr>
          <tr><th>Being payment for</th><td>{g.fund_name}{g.period ? ` — ${periodLabel(null, g.period)}` : ''}</td></tr>
          <tr><th>Amount</th><td className="r-amt">{naira(g.amount_kobo)}</td></tr>
          <tr><th>In words</th><td><i>{amountInWords(g.amount_kobo)}</i></td></tr>
          <tr><th>Paid by</th><td>{METHOD_LABEL[g.method]}</td></tr>
          <tr><th>Reference</th><td className="small">{g.reference}</td></tr>
          {by && <tr><th>{g.method === 'paystack' ? 'Verified' : 'Received by'}</th><td>{by}</td></tr>}
          {g.method === 'paystack' && !by && <tr><th>Verified</th><td>Paystack</td></tr>}
        </tbody></table>
        <p className="r-foot">&ldquo;God loves a cheerful giver.&rdquo; Thank you and God bless you.</p>
      </div>
    </div>
  );
}
