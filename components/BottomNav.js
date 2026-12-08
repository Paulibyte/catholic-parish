'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function BottomNav({ staff }) {
  const path = usePathname();
  const tabs = [
    { href: '/app', label: 'Home', i: '⌂', exact: true },
    { href: '/app/prayers', label: 'Prayers', i: '✝' },
    { href: '/app/rosary', label: 'Rosary', i: '❋' },
    { href: '/app/me', label: 'Me', i: '☺' },
    ...(staff ? [{ href: '/admin', label: 'Admin', i: '⚙' }] : []),
  ];
  return (
    <nav className="bottomnav"><div className="in">
      {tabs.map((t) => {
        const on = t.exact ? path === t.href : path.startsWith(t.href);
        return <Link key={t.href} href={t.href} className={on ? 'on' : ''}><span className="i">{t.i}</span>{t.label}</Link>;
      })}
    </div></nav>
  );
}
