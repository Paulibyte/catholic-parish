import Link from 'next/link';
import { GIVING_TABS } from '@/lib/givingAdmin';
export default function GivingTabs({ active }) {
  return <div className="tabs">{GIVING_TABS.map(([h, l]) => <Link key={h} href={h} className={`chip ${h === active ? 'on' : ''}`}>{l}</Link>)}</div>;
}
