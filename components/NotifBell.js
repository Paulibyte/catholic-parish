'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

export default function NotifBell() {
  const [n, setN] = useState(0);
  const path = usePathname();
  useEffect(() => {
    let stop = false;
    const load = () => fetch('/api/notifications/count', { cache: 'no-store' }).then((r) => r.json()).then((j) => !stop && setN(j.n || 0)).catch(() => {});
    load();
    const t = setInterval(load, 60000);
    const onFocus = () => load();
    window.addEventListener('focus', onFocus);
    window.addEventListener('pc:notifications', onFocus);
    return () => { stop = true; clearInterval(t); window.removeEventListener('focus', onFocus); window.removeEventListener('pc:notifications', onFocus); };
  }, [path]);
  return (
    <Link href="/app/notifications" aria-label={n ? `${n} new notifications` : 'Notifications'} style={{ position: 'relative', fontSize: '1.35rem', lineHeight: 1, padding: 4, display: 'inline-block' }}>
      {'\u{1F514}'}
      {n > 0 && <span style={{ position: 'absolute', top: -4, right: -6, background: 'var(--accent)', color: 'var(--ink)', borderRadius: 99, fontSize: '.65rem', fontWeight: 700, minWidth: 18, height: 18, display: 'grid', placeItems: 'center', padding: '0 4px', border: '2px solid var(--brand)' }}>{n > 99 ? '99+' : n}</span>}
    </Link>
  );
}
