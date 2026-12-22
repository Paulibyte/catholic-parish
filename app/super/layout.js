import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrent } from '@/lib/auth';
import LogoutButton from '@/components/LogoutButton';

export const dynamic = 'force-dynamic';

export default async function SuperLayout({ children }) {
  const ctx = await getCurrent();
  if (!ctx?.user?.is_super_admin) redirect('/app');
  return (
    <>
      <header className="topbar"><span className="crest">{'✝'}</span><div><div className="t">Platform owner</div><div className="s">{ctx.user.email}</div></div>
        <div className="right"><LogoutButton className="btn gold sm" /></div></header>
      <main className="shell"><div className="page">
        <div className="chips" style={{ marginBottom: 14 }}>
          <Link className="chip" href="/super">Parishes</Link>
          <Link className="chip" href="/super/diocese">Diocese &amp; leaders</Link>
          <Link className="chip" href="/super/support">Donations &amp; Paystack</Link>
          <Link className="chip" href="/super/hymns">Hymns</Link>
          <Link className="chip" href="/super/notifications">Notifications</Link>
          <Link className="chip" href="/super/app">Android app</Link>
          <Link className="chip" href="/super/system">System</Link>
        </div>
        {children}
      </div></main>
    </>
  );
}
