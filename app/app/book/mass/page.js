import { getCurrent } from '@/lib/auth';
import { q } from '@/lib/db';
import { bookingSettings, ensureBookingDefaults, lagosToday, addDays } from '@/lib/bookings';
import { payInfo } from '@/lib/payments';
import BookMassForm from '@/components/BookMassForm';

export const dynamic = 'force-dynamic';
export default async function BookMass() {
  const { user, parish } = await getCurrent();
  const s = bookingSettings(parish);
  await ensureBookingDefaults(parish.id);
  const types = await q('SELECT id, name, stipend_kobo, description FROM intention_types WHERE parish_id = $1 AND active ORDER BY sort_order, id', [parish.id]);
  const pay = await payInfo(parish, 'mass');
  const today = lagosToday();
  return (
    <div className="page">
      <h1>Book a Mass intention</h1>
      <p className="muted small" style={{ marginTop: -6 }}>Your intention is offered at the Mass you choose. Bookings close {s.cutoff_hours} hours before each Mass.</p>
      {s.mass_on && types.length
        ? <BookMassForm types={types.map((t) => ({ ...t, stipend_kobo: Number(t.stipend_kobo) }))} today={today} maxDate={addDays(today, s.days_ahead)} pay={pay} user={{ name: user.name, email: user.email || '' }} />
        : <p className="muted">Mass intentions are booked at the parish office.</p>}
    </div>
  );
}
