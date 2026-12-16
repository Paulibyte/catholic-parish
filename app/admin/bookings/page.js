import Link from 'next/link';
import { q } from '@/lib/db';
import { bookingPage } from '@/lib/bookingAdmin';
import { INTENTION_STATUS, lagosToday, addDays, prettyDate, prettyTime, weekdayOf } from '@/lib/bookings';
import { naira } from '@/lib/giving';
import BookingTabs from '@/components/admin/BookingTabs';
import AdminIntentions from '@/components/admin/AdminIntentions';
import PrintButton from '@/components/PrintButton';

export const dynamic = 'force-dynamic';
export default async function Intentions({ searchParams }) {
  const { parish, counts } = await bookingPage();
  const today = lagosToday();
  const date = /^\d{4}-\d{2}-\d{2}$/.test(searchParams?.date || '') ? searchParams.date : today;
  const rows = await q(`SELECT id, type_name, mass_time, mass_label, intention, requested_by, phone, amount_kobo, status, user_id IS NULL AS office
    FROM mass_intentions WHERE parish_id = $1 AND mass_date = $2 AND status <> 'cancelled' ORDER BY mass_time, type_name, id`, [parish.id, date]);
  const times = await q('SELECT time, label FROM mass_times WHERE parish_id = $1 AND weekday = $2 AND active ORDER BY time', [parish.id, weekdayOf(date)]);
  const allTimes = [...new Set([...times.map((t) => t.time), ...rows.map((r) => r.mass_time)])].sort();
  const label = (t) => times.find((x) => x.time === t)?.label || rows.find((r) => r.mass_time === t)?.mass_label;
  const week = Array.from({ length: 8 }, (_, i) => addDays(today, i));
  const types = await q('SELECT id, name, stipend_kobo FROM intention_types WHERE parish_id = $1 ORDER BY sort_order, id', [parish.id]);
  const shape = (r) => ({ id: r.id, type: r.type_name, intention: r.intention, by: r.requested_by, phone: r.phone, amount: Number(r.amount_kobo) ? naira(r.amount_kobo) : 'Free', status: r.status, statusLabel: INTENTION_STATUS[r.status], office: r.office });
  return (
    <>
      <h1 className="no-print">Bookings</h1>
      <BookingTabs active="/admin/bookings" counts={counts} />
      <div className="chips no-print" style={{ marginBottom: 10 }}>
        {week.map((d) => <Link key={d} href={`/admin/bookings?date=${d}`} className={`chip ${d === date ? 'on' : ''}`}>{d === today ? 'Today' : prettyDate(d).split(',')[0] + ' ' + Number(d.slice(8))}</Link>)}
        <form action="/admin/bookings" style={{ display: 'inline-flex', gap: 6 }}><input type="date" name="date" defaultValue={date} style={{ width: 'auto', padding: '4px 8px' }} /><button className="chip">Go</button></form>
      </div>
      <div className="intent-sheet">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, flex: 1 }}>Mass intentions &middot; {prettyDate(date)}</h2>
          <span className="no-print"><PrintButton label="Print for the altar" /></span>
        </div>
        <p className="small muted">{parish.name}</p>
        {allTimes.length === 0 && <p className="muted">No Mass is scheduled on this day.</p>}
        <AdminIntentions key={date} date={date} groups={allTimes.map((t) => ({ time: t, title: `${prettyTime(t)}${label(t) ? ` · ${label(t)}` : ''}`, items: rows.filter((r) => r.mass_time === t).map(shape) }))}
          types={types.map((t) => ({ id: t.id, name: t.name, stipend: Number(t.stipend_kobo) / 100 }))} times={times.map((t) => ({ time: t.time, title: `${prettyTime(t.time)}${t.label ? ` · ${t.label}` : ''}` }))} />
      </div>
    </>
  );
}
