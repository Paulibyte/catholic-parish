import Link from 'next/link';
import { getCurrent } from '@/lib/auth';
import { bookingSettings } from '@/lib/bookings';

export const dynamic = 'force-dynamic';
export default async function BookHub() {
  const { parish } = await getCurrent();
  const s = bookingSettings(parish);
  const items = [
    s.mass_on && ['/app/book/mass', '\u{1F56F}', 'Book a Mass intention', 'Thanksgiving, repose of a soul, birthday, special intentions'],
    s.prayer_on && ['/app/book/prayer', '\u{1F64F}', 'Prayer request', 'Ask the priest and parish to pray with you'],
    s.hall_on && ['/app/book/hall', '\u{1F3DB}', 'Book the hall', 'Weddings, receptions, burials and events'],
    ['/app/book/mine', '\u{1F4CB}', 'My bookings', 'See, pay for or cancel your bookings'],
  ].filter(Boolean);
  return (
    <div className="page">
      <h1>Bookings</h1>
      <div className="list">
        {items.map(([href, i, t, d]) => (
          <Link key={href} href={href}><span style={{ fontSize: 26 }}>{i}</span><div className="grow"><b>{t}</b><div className="small muted">{d}</div></div><span className="chev">&rsaquo;</span></Link>
        ))}
      </div>
      {s.office_note && <p className="small muted">{s.office_note}</p>}
    </div>
  );
}
