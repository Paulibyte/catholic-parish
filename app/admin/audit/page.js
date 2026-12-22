import { redirect } from 'next/navigation';
import { getCurrent } from '@/lib/auth';
import { q } from '@/lib/db';

export const dynamic = 'force-dynamic';
const LABEL = {
  'member.update': 'Changed a member', 'member.password_reset': 'Reset a member\u2019s password', 'account.deleted': 'Account deleted',
  'paystack.keys_saved': 'Saved Paystack keys', 'paystack.keys_removed': 'Removed Paystack keys',
  'account.added': 'Added bank account', 'account.updated': 'Edited bank account', 'account.removed': 'Removed bank account',
  'gift.recorded': 'Recorded a payment', 'gift.confirmed': 'Confirmed a transfer', 'gift.rejected': 'Rejected a transfer',
  'shop.paid_at_office': 'Shop payment at office', 'shop.order_cancelled': 'Cancelled a shop order', 'shop.settings': 'Changed shop settings',
  'hall.approved': 'Approved hall booking', 'hall.cancelled': 'Cancelled hall booking', 'hall.paid_at_office': 'Hall payment at office',
  'intention.cancelled': 'Cancelled a Mass intention', 'project.donation_recorded': 'Recorded project donation', 'chat.topic_saved': 'Changed chat topic',
};
const fmt = (d) => {
  const parts = Object.entries(d || {}).filter(([k, v]) => v !== undefined && v !== null && v !== '' && !['parish_id'].includes(k));
  return parts.map(([k, v]) => `${k.replace(/_/g, ' ')}: ${k.endsWith('kobo') ? `\u20A6${(Number(v) / 100).toLocaleString()}` : typeof v === 'object' ? JSON.stringify(v) : v}`).join(' \u00B7 ');
};

export default async function Audit({ searchParams }) {
  const ctx = await getCurrent();
  if (ctx.role !== 'admin' && !ctx.user.is_super_admin) redirect('/admin');
  const area = String(searchParams?.area || '');
  const rows = await q(`SELECT a.*, u.name FROM audit_log a LEFT JOIN users u ON u.id = a.user_id WHERE a.parish_id = $1 AND ($2 = '' OR a.action LIKE $2 || '.%') ORDER BY a.id DESC LIMIT 300`, [ctx.parish.id, area]);
  const areas = [['', 'All'], ['gift', 'Payments'], ['paystack', 'Paystack'], ['account', 'Bank accounts'], ['member', 'Members'], ['shop', 'Shop'], ['hall', 'Hall'], ['intention', 'Intentions'], ['project', 'Projects'], ['chat', 'Chat']];
  return (
    <>
      <h1>Activity log</h1>
      <p className="small muted" style={{ marginTop: -6 }}>Who did what, for money and other sensitive actions. Entries cannot be edited or deleted.</p>
      <div className="chips" style={{ marginBottom: 10 }}>{areas.map(([k, l]) => <a key={k} href={`/admin/audit${k ? `?area=${k}` : ''}`} className={`chip ${k === area ? 'on' : ''}`}>{l}</a>)}</div>
      <div className="card" style={{ padding: 8, overflowX: 'auto' }}>
        <table className="tbl"><thead><tr><th>When</th><th>Who</th><th>What</th><th>Details</th></tr></thead><tbody>
          {rows.map((r) => <tr key={r.id}><td className="small" style={{ whiteSpace: 'nowrap' }}>{new Date(r.created_at).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Lagos' })}</td>
            <td>{r.name || '\u2013'}</td><td>{LABEL[r.action] || r.action}</td><td className="small muted">{fmt(r.details)}</td></tr>)}
          {!rows.length && <tr><td colSpan={4} className="small muted">Nothing recorded yet.</td></tr>}
        </tbody></table>
      </div>
    </>
  );
}
