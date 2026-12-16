import Link from 'next/link';
const TABS = [['/admin/bookings', 'Mass intentions'], ['/admin/bookings/prayers', 'Prayer requests'], ['/admin/bookings/hall', 'Hall'], ['/admin/bookings/setup', 'Setup']];
export default function BookingTabs({ active, counts = {} }) {
  return <div className="tabs no-print">{TABS.map(([h, l]) => <Link key={h} href={h} className={`chip ${h === active ? 'on' : ''}`}>{l}{counts[h] ? ` (${counts[h]})` : ''}</Link>)}</div>;
}
