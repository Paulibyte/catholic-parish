import { redirect } from 'next/navigation';
import { getCurrent } from './auth.js';
import { FINANCE_ROLES } from './giving.js';

export async function financePage() {
  const ctx = await getCurrent();
  if (!FINANCE_ROLES.includes(ctx.role) && !ctx.user.is_super_admin) redirect('/admin');
  return ctx;
}
export const GIVING_TABS = [['/admin/giving', 'Overview'], ['/admin/giving/record', 'Record a payment'], ['/admin/giving/reports', 'Reports'], ['/admin/giving/setup', 'Setup']];
