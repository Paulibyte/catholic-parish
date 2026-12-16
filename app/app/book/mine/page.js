import { getCurrent } from '@/lib/auth';
import { q } from '@/lib/db';
import { INTENTION_STATUS, HALL_STATUS, SLOTS, prettyDate, prettyTime, massStart } from '@/lib/bookings';
import { naira } from '@/lib/giving';
import { payInfo } from '@/lib/payments';
import MyBookings from '@/components/MyBookings';

export const dynamic = 'force-dynamic';
export default async function Mine() {
  const { user, parish } = await getCurrent();
  const ints = await q(`SELECT id, type_name, mass_date::text AS d, mass_time, mass_label, intention, amount_kobo, status FROM mass_intentions
    WHERE user_id = $1 AND parish_id = $2 AND status <> 'cancelled' ORDER BY mass_date DESC, mass_time DESC LIMIT 40`, [user.id, parish.id]);
  const halls = await q(`SELECT hb.id, hb.event_date::text AS d, hb.slot, hb.event_type, hb.title, hb.status, hb.price_kobo, hb.deposit_kobo, hb.admin_note, h.name AS hall,
      COALESCE((SELECT SUM(amount_kobo) FROM gifts g WHERE g.purpose = 'hall' AND g.purpose_id = hb.id AND g.status = 'paid'), 0)::bigint AS paid,
      EXISTS (SELECT 1 FROM gifts g WHERE g.purpose = 'hall' AND g.purpose_id = hb.id AND g.status IN ('paid','reported')) AS has_pay,
      EXISTS (SELECT 1 FROM gifts g WHERE g.purpose = 'hall' AND g.purpose_id = hb.id AND g.status = 'reported') AS awaiting
    FROM hall_bookings hb JOIN halls h ON h.id = hb.hall_id WHERE hb.user_id = $1 AND hb.parish_id = $2 ORDER BY hb.event_date DESC LIMIT 20`, [user.id, parish.id]);
  const [mass, hall] = await Promise.all([payInfo(parish, 'mass'), payInfo(parish, 'hall')]);
  return (
    <div className="page">
      <h1>My bookings</h1>
      <MyBookings email={user.email || ''} pay={{ mass, hall }}
        intentions={ints.map((m) => ({ id: m.id, type: m.type_name, intention: m.intention, status: m.status, statusLabel: INTENTION_STATUS[m.status],
          when: `${prettyDate(m.d)}, ${prettyTime(m.mass_time)}`, amount: Number(m.amount_kobo) ? naira(m.amount_kobo) : null, amountNum: Number(m.amount_kobo) / 100,
          canPay: m.status === 'unpaid' && massStart(m.d, m.mass_time) > Date.now() }))}
        halls={halls.map((h) => {
          const balance = Math.max(0, Number(h.price_kobo || 0) - Number(h.paid));
          return { id: h.id, hall: h.hall, when: `${prettyDate(h.d)} \u00B7 ${SLOTS[h.slot].split(' (')[0]}`, event: h.title ? `${h.event_type}: ${h.title}` : h.event_type,
            status: h.status, statusLabel: h.awaiting ? 'Payment being confirmed' : HALL_STATUS[h.status], note: h.admin_note,
            price: h.price_kobo != null && ['approved', 'confirmed', 'completed'].includes(h.status) ? naira(h.price_kobo) : null, deposit: h.deposit_kobo ? naira(h.deposit_kobo) : null,
            paid: naira(h.paid), balanceNum: h.awaiting ? 0 : balance / 100, depositNum: h.deposit_kobo ? Math.max(0, Number(h.deposit_kobo) - Number(h.paid)) / 100 : 0,
            canCancel: ['requested', 'approved'].includes(h.status) && !h.has_pay };
        })} />
    </div>
  );
}
