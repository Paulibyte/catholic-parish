import Link from 'next/link';
import { getCurrent } from '@/lib/auth';
import { shopSettings } from '@/lib/shop';
import { payInfo } from '@/lib/payments';
import Checkout from '@/components/Checkout';

export const dynamic = 'force-dynamic';
export default async function Cart() {
  const { user, parish } = await getCurrent();
  const s = shopSettings(parish);
  const pay = await payInfo(parish, 'shop');
  return (
    <div className="page">
      <Link href="/app/shop" className="small">&lsaquo; Keep shopping</Link>
      <h1>Your cart</h1>
      <Checkout pid={parish.id} pay={pay} user={{ email: user.email || '', phone: user.phone || '' }}
        settings={{ delivery_on: s.delivery_on, delivery_fee: Number(s.delivery_fee_kobo) / 100, delivery_note: s.delivery_note, pickup_note: s.pickup_note, pay_at_office: s.pay_at_office }} />
    </div>
  );
}
