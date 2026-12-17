import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getCurrent } from '@/lib/auth';
import { q } from '@/lib/db';
import { CATEGORIES } from '@/lib/content/prayers.js';
import PrayerRowActions from '@/components/admin/PrayerRowActions';

export const dynamic = 'force-dynamic';

export default async function AdminPrayers() {
  const ctx = await getCurrent();
  if (!['admin', 'priest'].includes(ctx.role) && !ctx.user.is_super_admin) redirect(ctx.role === 'finance' ? '/admin/giving' : ctx.role === 'catechist' ? '/admin/chat' : ctx.role === 'shop' ? '/admin/shop' : '/app');
  const { parish } = ctx;
  const rows = await q(
    `SELECT key, MAX(title) FILTER (WHERE parish_id IS NOT NULL) AS ptitle, MAX(title) FILTER (WHERE parish_id IS NULL) AS stitle,
            BOOL_OR(parish_id IS NULL) AS shared, BOOL_OR(parish_id IS NOT NULL) AS custom,
            BOOL_AND(is_active) FILTER (WHERE parish_id IS NOT NULL) AS pactive,
            MAX(category) AS category, MIN(sort_order) AS sort
     FROM prayers WHERE parish_id IS NULL OR parish_id = $1 GROUP BY key ORDER BY MIN(sort_order), key`,
    [parish.id]
  );
  const label = Object.fromEntries(CATEGORIES.map((c) => [c.key, c.label]));
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <h1 style={{ flex: 1 }}>Prayers</h1>
        <Link className="btn sm" href="/admin/prayers/edit">+ New prayer</Link>
      </div>
      <p className="muted small">Edit any prayer to make a parish version (for example, a local wording, the parish prayer, or a priest&rsquo;s recording). Restoring brings back the shared version.</p>
      {[...CATEGORIES, { key: 'parish', label: 'Parish Prayers' }].map((c) => {
        const list = rows.filter((r) => (r.category in label ? r.category : 'parish') === c.key);
        if (!list.length) return null;
        return (
          <div key={c.key}>
            <div className="section-label">{c.label}</div>
            <div className="list">
              {list.map((r) => (
                <div className="row" key={r.key}>
                  <div className="grow">
                    {r.ptitle || r.stitle}{' '}
                    {r.custom && !r.shared && <span className="badge">Parish only</span>}
                    {r.custom && r.shared && <span className="badge">Customised</span>}
                    {r.custom && r.pactive === false && <> <span className="badge warn">Hidden</span></>}
                  </div>
                  <PrayerRowActions k={r.key} custom={r.custom} shared={r.shared} hidden={r.pactive === false} />
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
