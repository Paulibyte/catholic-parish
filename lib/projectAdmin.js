import { redirect } from 'next/navigation';
import { getCurrent } from './auth.js';
import { PROJECT_STAFF, PROJECT_EDITORS, PROJECT_MONEY } from './projects.js';

export async function projectPage() {
  const ctx = await getCurrent();
  const sup = ctx.user.is_super_admin;
  if (!PROJECT_STAFF.includes(ctx.role) && !sup) redirect('/admin');
  return { ...ctx, canEdit: PROJECT_EDITORS.includes(ctx.role) || sup, canMoney: PROJECT_MONEY.includes(ctx.role) || sup };
}
