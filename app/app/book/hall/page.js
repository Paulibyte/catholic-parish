import { getCurrent } from '@/lib/auth';
import { q } from '@/lib/db';
import { fileUrl } from '@/lib/storage';
import { bookingSettings, lagosToday, addDays, EVENT_TYPES } from '@/lib/bookings';
import HallForm from '@/components/HallForm';

export const dynamic = 'force-dynamic';
export default async function BookHall() {
  const { user, parish } = await getCurrent();
  const s = bookingSettings(parish);
  const halls = await q('SELECT id, name, capacity, description, photo_path, price_full_kobo, price_half_kobo, deposit_kobo, rules FROM halls WHERE parish_id = $1 AND active ORDER BY sort_order, id', [parish.id]);
  const today = lagosToday();
  return (
    <div className="page">
      <h1>Book the hall</h1>
      <p className="muted small" style={{ marginTop: -6 }}>Pick a free date, send your request, and pay once the parish approves it.</p>
      {s.hall_on
        ? <HallForm halls={halls.map((h) => ({ ...h, photo_url: fileUrl(h.photo_path), price_full_kobo: h.price_full_kobo && Number(h.price_full_kobo), price_half_kobo: h.price_half_kobo && Number(h.price_half_kobo), deposit_kobo: h.deposit_kobo && Number(h.deposit_kobo) }))}
            earliest={addDays(today, s.hall_min_days)} latest={addDays(today, s.hall_days_ahead)} eventTypes={EVENT_TYPES} user={{ name: user.name, phone: user.phone || '' }} />
        : <p className="muted">Please contact the parish office to book the hall.</p>}
    </div>
  );
}
