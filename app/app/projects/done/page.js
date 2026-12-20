import Link from 'next/link';
import { getCurrent } from '@/lib/auth';
import { one } from '@/lib/db';
import { verifyGift, naira } from '@/lib/giving';

export const dynamic = 'force-dynamic';
export default async function Done({ searchParams }) {
  const { user } = await getCurrent();
  const ref = String(searchParams?.reference || searchParams?.trxref || '');
  let g = ref ? await one(`SELECT * FROM gifts WHERE reference = $1 AND user_id = $2 AND purpose = 'project'`, [ref, user.id]) : null;
  if (g && g.status !== 'paid') { try { g = (await verifyGift(ref)) || g; } catch {} }
  return (
    <div className="page" style={{ textAlign: 'center' }}>
      {g?.status === 'paid' ? <><div style={{ fontSize: 52, marginTop: 20 }}>{'\u26EA'}</div><h1>Thank you!</h1><p>{naira(g.amount_kobo)} received for {g.fund_name.replace(/^Project: /, '')}. Receipt {g.receipt_no}. God bless you.</p></>
        : g?.status === 'failed' ? <><h1>Payment not completed</h1><p className="muted">Nothing was charged.</p></>
        : <><h1>Payment is being confirmed</h1><p className="muted">It will show on the project once Paystack confirms it.</p></>}
      {g && <div className="row-actions" style={{ justifyContent: 'center' }}><Link className="btn" href={`/app/projects/${g.purpose_id}`}>Back to the project</Link>{g.status === 'paid' && <Link className="btn ghost" href={`/app/give/receipt/${g.id}`}>Receipt</Link>}</div>}
    </div>
  );
}
