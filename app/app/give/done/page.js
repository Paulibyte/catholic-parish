import Link from 'next/link';
import { getCurrent } from '@/lib/auth';
import { one } from '@/lib/db';
import { verifyGift, naira } from '@/lib/giving';

export const dynamic = 'force-dynamic';

// Paystack sends the member back here after paying.
export default async function Done({ searchParams }) {
  const { user } = await getCurrent();
  const ref = String(searchParams?.reference || searchParams?.trxref || '');
  let g = ref ? await one('SELECT * FROM gifts WHERE reference = $1 AND user_id = $2', [ref, user.id]) : null;
  if (g && g.status !== 'paid') { try { g = (await verifyGift(ref)) || g; } catch {} }
  return (
    <div className="page" style={{ textAlign: 'center' }}>
      {g?.status === 'paid' ? <>
        <div style={{ fontSize: 52, marginTop: 20 }}>{'\u{1F64F}'}</div>
        <h1>Thank you!</h1>
        <p>{naira(g.amount_kobo)} received for <b>{g.fund_name}</b>.<br />Receipt {g.receipt_no}. God bless you.</p>
        <div className="row-actions" style={{ justifyContent: 'center' }}>
          <Link className="btn" href={`/app/give/receipt/${g.id}`}>View receipt</Link>
          <Link className="btn ghost" href="/app/give">Back to Giving</Link>
        </div>
      </> : g?.status === 'failed' ? <>
        <h1>Payment not completed</h1>
        <p className="muted">Nothing was charged. You can try again.</p>
        <Link className="btn" href="/app/give">Try again</Link>
      </> : g ? <>
        <h1>Payment is being confirmed</h1>
        <p className="muted">Paystack has not confirmed this payment yet. It will show in your giving history once confirmed.</p>
        <Link className="btn" href="/app/give">Back to Giving</Link>
      </> : <>
        <h1>Payment not found</h1>
        <Link className="btn" href="/app/give">Back to Giving</Link>
      </>}
    </div>
  );
}
