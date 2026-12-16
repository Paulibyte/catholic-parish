import Link from 'next/link';
import { getCurrent } from '@/lib/auth';
import { one } from '@/lib/db';
import { verifyGift, naira } from '@/lib/giving';

export const dynamic = 'force-dynamic';
// Paystack returns here after a booking payment.
export default async function Done({ searchParams }) {
  const { user } = await getCurrent();
  const ref = String(searchParams?.reference || searchParams?.trxref || '');
  let g = ref ? await one('SELECT * FROM gifts WHERE reference = $1 AND user_id = $2', [ref, user.id]) : null;
  if (g && g.status !== 'paid') { try { g = (await verifyGift(ref)) || g; } catch {} }
  return (
    <div className="page" style={{ textAlign: 'center' }}>
      {g?.status === 'paid' ? <>
        <div style={{ fontSize: 52, marginTop: 20 }}>{'\u{1F64F}'}</div>
        <h1>Payment received</h1>
        <p>{naira(g.amount_kobo)} for {g.fund_name}.<br />Receipt {g.receipt_no}.</p>
        <div className="row-actions" style={{ justifyContent: 'center' }}>
          <Link className="btn" href="/app/book/mine">My bookings</Link>
          <Link className="btn ghost" href={`/app/give/receipt/${g.id}`}>Receipt</Link>
        </div>
      </> : g?.status === 'failed' ? <>
        <h1>Payment not completed</h1><p className="muted">Nothing was charged. You can try again from My bookings.</p>
        <Link className="btn" href="/app/book/mine">My bookings</Link>
      </> : <>
        <h1>Payment is being confirmed</h1><p className="muted">It will show in My bookings once Paystack confirms it.</p>
        <Link className="btn" href="/app/book/mine">My bookings</Link>
      </>}
    </div>
  );
}
