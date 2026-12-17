import { redirect } from 'next/navigation';
import { getCurrent } from '@/lib/auth';
import { q } from '@/lib/db';
import MembersTable from '@/components/admin/MembersTable';

export const dynamic = 'force-dynamic';

export default async function Members({ searchParams }) {
  const ctx = await getCurrent();
  if (!['admin', 'priest', 'finance'].includes(ctx.role) && !ctx.user.is_super_admin) redirect(ctx.role === 'catechist' ? '/admin/chat' : ctx.role === 'shop' ? '/admin/shop' : '/app');
  if (ctx.role === 'finance') redirect('/admin/giving');
  if (ctx.role !== 'admin') redirect('/admin/prayers');
  const term = `%${(searchParams.q || '').trim()}%`;
  const rows = await q(
    `SELECT u.id, u.name, u.email, u.phone, m.role, m.status, m.society, m.joined_at
     FROM memberships m JOIN users u ON u.id = m.user_id
     WHERE m.parish_id = $1 AND (u.name ILIKE $2 OR COALESCE(u.phone,'') ILIKE $2 OR COALESCE(u.email,'') ILIKE $2)
     ORDER BY (m.status = 'pending') DESC, u.name LIMIT 300`,
    [ctx.parish.id, term]
  );
  const pending = rows.filter((r) => r.status === 'pending').length;
  return (
    <div>
      <h1>Members</h1>
      <p className="muted small">{rows.length} shown{pending ? ` · ${pending} awaiting approval` : ''}. Make the priest(s) and catechists here so they can manage prayers now and answer chats later.</p>
      <form style={{ marginBottom: 12 }}><input name="q" defaultValue={searchParams.q || ''} placeholder="Search by name, phone or email" /></form>
      <MembersTable rows={rows.map((r) => ({ ...r, joined_at: String(r.joined_at) }))} me={ctx.user.id} />
    </div>
  );
}
