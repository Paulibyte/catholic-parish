import { requireSuperPage } from '@/lib/auth';
import { q } from '@/lib/db';
import SuperPanel from '@/components/admin/SuperPanel';

export const dynamic = 'force-dynamic';

export default async function Super() {
  await requireSuperPage();
  const parishes = await q(
    `SELECT p.id, p.slug, p.name, p.diocese, p.active, p.created_at,
            COUNT(m.user_id) FILTER (WHERE m.status = 'active') AS members
     FROM parishes p LEFT JOIN memberships m ON m.parish_id = p.id GROUP BY p.id ORDER BY p.name`
  );
  return (
    <>
      <h1>Parishes</h1>
      <SuperPanel parishes={parishes.map((p) => ({ ...p, members: Number(p.members), created_at: String(p.created_at) }))} />
    </>
  );
}
