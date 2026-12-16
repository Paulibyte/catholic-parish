import { redirect } from 'next/navigation';
import { getCurrent } from './auth.js';
import { one } from './db.js';
import { BOOKING_ROLES, ensureBookingDefaults } from './bookings.js';

export async function bookingPage() {
  const ctx = await getCurrent();
  if (!BOOKING_ROLES.includes(ctx.role) && !ctx.user.is_super_admin) redirect('/admin');
  await ensureBookingDefaults(ctx.parish.id);
  const c = await one(`SELECT (SELECT COUNT(*) FROM prayer_requests WHERE parish_id = $1 AND status = 'new')::int AS prayers,
    (SELECT COUNT(*) FROM hall_bookings WHERE parish_id = $1 AND status = 'requested')::int AS hall`, [ctx.parish.id]);
  return { ...ctx, counts: { '/admin/bookings/prayers': c.prayers, '/admin/bookings/hall': c.hall } };
}
