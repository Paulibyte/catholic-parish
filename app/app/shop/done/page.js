import Link from 'next/link';
import { getCurrent } from '@/lib/auth';
import { one } from '@/lib/db';
import { verifyGift, naira } from '@/lib/giving';

export const dynamic = 'force-dynamic';
// Paystack returns here after paying for an order.
export default async function Done({ searchParams }) {
  const { user } = await getCurrent();
  const ref = String(searchParams?.reference || searchParams?.trxref || '');
  let g = ref ? await one(`SELECT * FROM gifts WHERE reference = $1 AND user_id = $2 AND purpose = 'shop'`, [ref, user.id]) : null;
  if (g && g.status !== 'paid') { try { g = (await verifyGift(ref)) || g; } catch {} }
  return (
    <div className="page" style={{ textAlign: 'center' }}>
      {g?.status === 'paid' ? <>
        <div style={{ fontSize: 52, marginTop: 20 }}>{'\u{1F6CD}'}</div>
        <h1>Thank you!</h1>
        <p>{naira(g.amount_kobo)} received. We are preparing your order and will tell you when it is ready.</p>
      </> : g?.status === 'failed' ? <><h1>Payment not completed</h1><p className="muted">Nothing was charged. You can pay from the order page.</p></>
        : <><h1>Payment is being confirmed</h1><p className="muted">Your order will update once Paystack confirms it.</p></>}
      {g && <Link className="btn" href={`/app/shop/orders/${g.purpose_id}`}>View order</Link>}
    </div>
  );
}
