import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { getCurrent, STAFF_ROLES } from '@/lib/auth';
import TopBar from '@/components/TopBar';
import BottomNav from '@/components/BottomNav';
import { brandStyle } from '@/components/brand';
import LogoutButton from '@/components/LogoutButton';
import NativeBridge from '@/components/NativeBridge';
import SafeNative from '@/components/SafeNative';
import NotifBell from '@/components/NotifBell';

export const dynamic = 'force-dynamic';

export default async function AppLayout({ children }) {
  const ctx = await getCurrent();
  if (!ctx) redirect('/login');
  if (ctx.user.must_change_password && headers().get('x-pathname') !== '/app/me/password') redirect('/app/me/password');
  if (!ctx.parish) redirect(ctx.user.is_super_admin ? '/super' : '/');
  if (ctx.status !== 'active') redirect('/pending');
  if (false) {
    return (
      <main className="center-screen" style={brandStyle(ctx.parish)}>
        <div className="auth card" style={{ textAlign: 'center' }}>
          <h2>{ctx.status === 'pending' ? 'Awaiting approval' : 'Membership on hold'}</h2>
          <p className="muted">{ctx.status === 'pending'
            ? `Thank you for joining ${ctx.parish.name}. The parish office will approve your membership shortly.`
            : 'Please contact the parish office.'}</p>
          <LogoutButton />
        </div>
      </main>
    );
  }
  return (
    <div style={brandStyle(ctx.parish)}>
      <TopBar parish={ctx.parish} right={<NotifBell />} />
      <main className="shell">{children}</main>
      <BottomNav staff={STAFF_ROLES.includes(ctx.role)} />
      <SafeNative><NativeBridge /></SafeNative>
    </div>
  );
}
