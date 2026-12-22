import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { one } from '@/lib/db';
import { COOKIE, verifySession } from '@/lib/session';
import { brandStyle } from '@/components/brand';
import LogoutButton from '@/components/LogoutButton';

export const dynamic = 'force-dynamic';
// Shown to members whose membership is awaiting approval or on hold. Nothing else of the parish is loaded.
export default async function Pending() {
  const s = await verifySession(cookies().get(COOKIE)?.value);
  if (!s?.uid) redirect('/login');
  const m = await one(`SELECT m.status, p.name, p.primary_color, p.accent_color, p.phone FROM memberships m JOIN parishes p ON p.id = m.parish_id WHERE m.user_id = $1 AND m.parish_id = $2`, [s.uid, s.pid || 0]);
  if (!m || m.status === 'active') redirect('/app');
  return (
    <main className="center-screen" style={brandStyle(m)}>
      <div className="auth card" style={{ textAlign: 'center' }}>
        <h2>{m.status === 'pending' ? 'Awaiting approval' : 'Membership on hold'}</h2>
        <p className="muted">{m.status === 'pending'
          ? `Thank you for joining ${m.name}. The parish office will approve your membership shortly.`
          : `Please contact the parish office${m.phone ? ` (${m.phone})` : ''}.`}</p>
        <LogoutButton />
      </div>
    </main>
  );
}
