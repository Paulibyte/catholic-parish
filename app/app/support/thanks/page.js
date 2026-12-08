import Link from 'next/link';
import { verifyAndRecord, naira } from '@/lib/paystack';

export const dynamic = 'force-dynamic';

// Paystack returns the member here. We confirm the payment with Paystack before thanking them.
export default async function Thanks({ searchParams }) {
  const ref = searchParams.reference || searchParams.trxref;
  let d = null, problem = false;
  if (ref) { try { d = await verifyAndRecord(ref); } catch { problem = true; } }
  const ok = d?.status === 'success';
  return (
    <div className="page" style={{ textAlign: 'center' }}>
      <div style={{ fontSize: '3rem', marginTop: 20 }}>{ok ? '❤' : '⏳'}</div>
      <h1>{ok ? 'Thank you!' : d?.status === 'failed' ? 'Payment not completed' : 'Checking your payment'}</h1>
      <p className="muted">
        {ok ? `Your gift of ${naira(d.amount_kobo)} has been received. May God reward your generosity.`
          : d?.status === 'failed' ? 'No money was taken. You can try again whenever you like.'
          : problem ? 'We could not confirm the payment right now. If you were charged, it will show under My gifts shortly.'
          : 'If you completed the payment, it will show under My gifts shortly.'}
      </p>
      <div className="row-actions" style={{ justifyContent: 'center' }}>
        <Link className="btn" href="/app">Home</Link>
        <Link className="btn ghost" href="/app/support">My gifts</Link>
      </div>
    </div>
  );
}
