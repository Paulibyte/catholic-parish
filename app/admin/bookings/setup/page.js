import { q } from '@/lib/db';
import { fileUrl } from '@/lib/storage';
import { bookingPage } from '@/lib/bookingAdmin';
import { bookingSettings, lagosToday } from '@/lib/bookings';
import BookingTabs from '@/components/admin/BookingTabs';
import BookingSetup from '@/components/admin/BookingSetup';

export const dynamic = 'force-dynamic';
export default async function Setup() {
  const { parish, counts } = await bookingPage();
  const [times, types, halls, blocks, accounts] = await Promise.all([
    q('SELECT id, weekday, time, label, max_intentions, active FROM mass_times WHERE parish_id = $1 ORDER BY weekday, time', [parish.id]),
    q('SELECT id, name, stipend_kobo, description, active, sort_order FROM intention_types WHERE parish_id = $1 ORDER BY sort_order, id', [parish.id]),
    q('SELECT * FROM halls WHERE parish_id = $1 ORDER BY sort_order, id', [parish.id]),
    q(`SELECT b.id, b.day::text AS day, b.reason, h.name AS hall FROM hall_blocks b LEFT JOIN halls h ON h.id = b.hall_id WHERE b.parish_id = $1 AND b.day >= $2 ORDER BY b.day`, [parish.id, lagosToday()]),
    q('SELECT id, bank_name, account_number FROM parish_accounts WHERE parish_id = $1 AND active ORDER BY id', [parish.id]),
  ]);
  const k = (v) => (v == null ? '' : Number(v) / 100);
  return (
    <>
      <h1>Bookings</h1>
      <BookingTabs active="/admin/bookings/setup" counts={counts} />
      <BookingSetup settings={bookingSettings(parish)} times={times} accounts={accounts} blocks={blocks}
        types={types.map((t) => ({ ...t, stipend: k(t.stipend_kobo) }))}
        halls={halls.map((h) => ({ id: h.id, name: h.name, capacity: h.capacity || '', description: h.description || '', rules: h.rules || '', photo_path: h.photo_path, photo_url: fileUrl(h.photo_path),
          price_full: k(h.price_full_kobo), price_half: k(h.price_half_kobo), deposit: k(h.deposit_kobo), active: h.active, sort_order: h.sort_order }))} />
    </>
  );
}
