import { redirect } from 'next/navigation';
import { getCurrent } from '@/lib/auth';
import { q } from '@/lib/db';
import SuperPanel from '@/components/admin/SuperPanel';
import LogoutButton from '@/components/LogoutButton';

export const dynamic = 'force-dynamic';

export default async function Super() {
  const ctx = await getCurrent();
  if (!ctx?.user?.is_super_admin) redirect('/app');
  const parishes = await q(
    `SELECT p.id, p.slug, p.name, p.diocese, p.active, p.created_at,
            COUNT(m.user_id) FILTER (WHERE m.status = 'active') AS members
     FROM parishes p LEFT JOIN memberships m ON m.parish_id = p.id GROUP BY p.id ORDER BY p.name`
  );
  return (
    <main className="shell"><div className="page">
      <div style={{ display: 'flex', alignItems: 'center' }}><h1 style={{ flex: 1 }}>Platform: Parishes</h1><LogoutButton className="btn ghost sm" /></div>
      <SuperPanel parishes={parishes.map((p) => ({ ...p, members: Number(p.members), created_at: String(p.created_at) }))} />
    </div></main>
  );
}
