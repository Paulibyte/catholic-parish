import { redirect } from 'next/navigation';
import { q } from '@/lib/db';
import { shopSettings } from '@/lib/shop';
import { shopPage } from '@/lib/shopAdmin';
import ShopTabs from '@/components/admin/ShopTabs';
import ShopSettings from '@/components/admin/ShopSettings';

export const dynamic = 'force-dynamic';
export default async function Settings() {
  const { parish, role, counts, user } = await shopPage();
  if (role === 'shop' && !user.is_super_admin) redirect('/admin/shop');
  const s = shopSettings(parish);
  const [cats, accounts] = await Promise.all([
    q('SELECT id, name, icon, sort_order, (SELECT COUNT(*)::int FROM shop_products p WHERE p.category_id = c.id) AS n FROM shop_categories c WHERE parish_id = $1 ORDER BY sort_order, id', [parish.id]),
    q('SELECT id, bank_name, account_number FROM parish_accounts WHERE parish_id = $1 AND active ORDER BY id', [parish.id]),
  ]);
  return (
    <>
      <h1>Parish Shop</h1>
      <ShopTabs active="/admin/shop/settings" counts={counts} />
      <ShopSettings settings={{ ...s, delivery_fee: Number(s.delivery_fee_kobo) / 100, account_id: s.account_id || '' }} cats={cats} accounts={accounts} />
    </>
  );
}
