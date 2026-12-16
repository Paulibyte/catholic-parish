import { q } from '@/lib/db';
import { bookingPage } from '@/lib/bookingAdmin';
import BookingTabs from '@/components/admin/BookingTabs';
import AdminPrayers from '@/components/admin/AdminPrayers';
import PrintButton from '@/components/PrintButton';

export const dynamic = 'force-dynamic';
export default async function Prayers({ searchParams }) {
  const { parish, counts } = await bookingPage();
  const show = searchParams?.show === 'prayed' ? 'prayed' : 'new';
  const rows = await q(`SELECT id, name, request, anonymous, status, created_at FROM prayer_requests WHERE parish_id = $1 AND status = $2 ORDER BY created_at ${show === 'new' ? 'ASC' : 'DESC'} LIMIT 200`, [parish.id, show]);
  return (
    <>
      <h1 className="no-print">Bookings</h1>
      <BookingTabs active="/admin/bookings/prayers" counts={counts} />
      <div className="intent-sheet">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, flex: 1 }}>Prayer requests</h2>
          <span className="no-print chips"><a className={`chip ${show === 'new' ? 'on' : ''}`} href="?show=new">New</a><a className={`chip ${show === 'prayed' ? 'on' : ''}`} href="?show=prayed">Prayed for</a><PrintButton label="Print" /></span>
        </div>
        <AdminPrayers rows={rows.map((r) => ({ id: r.id, name: r.anonymous ? null : r.name, realName: r.name, request: r.request, status: r.status, at: new Date(r.created_at).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Lagos' }) }))} />
      </div>
    </>
  );
}
