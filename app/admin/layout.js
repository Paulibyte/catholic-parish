import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrent, STAFF_ROLES } from '@/lib/auth';
import TopBar from '@/components/TopBar';
import BottomNav from '@/components/BottomNav';
import { brandStyle } from '@/components/brand';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }) {
  const ctx = await getCurrent();
  if (!ctx?.parish || ctx.status !== 'active' || !STAFF_ROLES.includes(ctx.role)) redirect('/app');
  const tabs = ctx.role === 'admin'
    ? [['/admin', 'Parish settings'], ['/admin/members', 'Members'], ['/admin/audit', 'Activity'], ['/admin/giving', 'Giving'], ['/admin/shop', 'Shop'], ['/admin/projects', 'Projects'], ['/admin/bookings', 'Bookings'], ['/admin/chat', 'Chat'], ['/admin/news', 'News'], ['/admin/reflections', 'Reflections'], ['/admin/readings', 'Readings'], ['/admin/prayers', 'Prayers']]
    : ctx.role === 'finance'
      ? [['/admin/giving', 'Giving'], ['/admin/shop', 'Shop'], ['/admin/projects', 'Projects']]
      : ctx.role === 'catechist' ? [['/admin/chat', 'Chat']]
      : ctx.role === 'shop' ? [['/admin/shop', 'Shop']]
      : [['/admin/projects', 'Projects'], ['/admin/bookings', 'Bookings'], ['/admin/chat', 'Chat'], ['/admin/news', 'News'], ['/admin/reflections', 'Reflections'], ['/admin/readings', 'Readings'], ['/admin/prayers', 'Prayers']];
  tabs.push(['/admin/help', '? Help']);
  return (
    <div style={brandStyle(ctx.parish)}>
      <TopBar parish={ctx.parish} right={ctx.user.is_super_admin ? <Link href="/super" className="small">Platform</Link> : null} />
      <main className="shell"><div className="page">
        {tabs.length > 0 && <div className="chips" style={{ marginBottom: 14 }}>{tabs.map(([h, l]) => <Link key={h} href={h} className="chip">{l}</Link>)}</div>}
        {children}
      </div></main>
      <BottomNav staff />
    </div>
  );
}
