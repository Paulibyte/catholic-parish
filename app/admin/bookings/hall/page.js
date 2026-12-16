import { q } from '@/lib/db';
import { bookingPage } from '@/lib/bookingAdmin';
import { HALL_STATUS, SLOTS, prettyDate, lagosToday } from '@/lib/bookings';
import { naira } from '@/lib/giving';
import BookingTabs from '@/components/admin/BookingTabs';
import AdminHall from '@/components/admin/AdminHall';

export const dynamic = 'force-dynamic';
export default async function Hall({ searchParams }) {
  const { parish, counts } = await bookingPage();
  const past = searchParams?.show === 'past';
  const rows = await q(`SELECT hb.*, hb.event_date::text AS d, h.name AS hall, h.price_full_kobo, h.price_half_kobo, h.deposit_kobo AS hall_deposit, u.email,
      COALESCE((SELECT SUM(amount_kobo) FROM gifts g WHERE g.purpose = 'hall' AND g.purpose_id = hb.id AND g.status = 'paid'), 0)::bigint AS paid,
      EXISTS (SELECT 1 FROM gifts g WHERE g.purpose = 'hall' AND g.purpose_id = hb.id AND g.status = 'reported') AS awaiting
    FROM hall_bookings hb JOIN halls h ON h.id = hb.hall_id LEFT JOIN users u ON u.id = hb.user_id
    WHERE hb.parish_id = $1 AND ${past ? `(hb.event_date < $2 OR hb.status IN ('rejected','cancelled','completed'))` : `hb.event_date >= $2 AND hb.status IN ('requested','approved','confirmed')`}
    ORDER BY hb.event_date ${past ? 'DESC' : 'ASC'}, hb.slot LIMIT 200`, [parish.id, lagosToday()]);
  const shape = (b) => ({
    id: b.id, hall: b.hall, when: `${prettyDate(b.d)} · ${SLOTS[b.slot]}`, event: b.title ? `${b.event_type}: ${b.title}` : b.event_type, guests: b.guests,
    contact: b.contact_name, phone: b.contact_phone, notes: b.notes, status: b.status, statusLabel: HALL_STATUS[b.status], note: b.admin_note, awaiting: b.awaiting,
    suggested: Number(b.price_kobo ?? (b.slot === 'full' ? b.price_full_kobo : b.price_half_kobo || b.price_full_kobo) ?? 0) / 100,
    suggestedDeposit: b.deposit_kobo != null ? Number(b.deposit_kobo) / 100 : b.hall_deposit != null ? Number(b.hall_deposit) / 100 : '',
    price: b.price_kobo != null ? naira(b.price_kobo) : null, paid: naira(b.paid), balance: Math.max(0, Number(b.price_kobo || 0) - Number(b.paid)) / 100,
  });
  const requests = rows.filter((r) => r.status === 'requested').map(shape);
  const others = rows.filter((r) => past || r.status !== 'requested').map(shape);
  return (
    <>
      <h1>Bookings</h1>
      <BookingTabs active="/admin/bookings/hall" counts={counts} />
      <div className="chips" style={{ marginBottom: 10 }}>
        <a className={`chip ${!past ? 'on' : ''}`} href="?">Upcoming</a><a className={`chip ${past ? 'on' : ''}`} href="?show=past">Past &amp; closed</a>
        <a className="chip" href="/admin/bookings/setup#halls">Halls &amp; closed dates</a>
      </div>
      <AdminHall requests={past ? [] : requests} bookings={others} />
    </>
  );
}
