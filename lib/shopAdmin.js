import { redirect } from 'next/navigation';
import { getCurrent } from './auth.js';
import { one } from './db.js';
import { SHOP_ROLES, ensureCategories } from './shop.js';

export async function shopPage() {
  const ctx = await getCurrent();
  if (!SHOP_ROLES.includes(ctx.role) && !ctx.user.is_super_admin) redirect('/admin');
  await ensureCategories(ctx.parish.id);
  const c = await one(`SELECT COUNT(*) FILTER (WHERE status = 'paid')::int AS prep, COUNT(*) FILTER (WHERE status = 'unpaid' AND pay_at_office)::int AS office FROM shop_orders WHERE parish_id = $1`, [ctx.parish.id]);
  return { ...ctx, counts: c };
}
