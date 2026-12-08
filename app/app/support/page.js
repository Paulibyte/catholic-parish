import { getCurrent } from '@/lib/auth';
import { q } from '@/lib/db';
import { getSetting, paystackKeys } from '@/lib/settings';
import { naira } from '@/lib/paystack';
import SupportForm from '@/components/SupportForm';

export const dynamic = 'force-dynamic';
const LABEL = { success: 'Received', confirmed: 'Received', reported: 'Awaiting confirmation', pending: 'Not completed', failed: 'Not completed', rejected: 'Not found' };

export default async function Support() {
  const ctx = await getCurrent();
  const [s, keys, mine] = await Promise.all([
    getSetting('support'), paystackKeys(),
    q(`SELECT amount_kobo, method, status, created_at FROM donations WHERE user_id = $1 AND status <> 'pending' ORDER BY created_at DESC LIMIT 10`, [ctx.user.id]),
  ]);
  return (
    <div className="page">
      <img src="/images/holy-family.png" alt="" style={{ width: 96, height: 96, borderRadius: '50%', objectFit: 'cover', display: 'block', margin: '4px auto 10px', border: '3px solid var(--accent)' }} />
      <h1 style={{ textAlign: 'center' }}>{s.title}</h1>
      <p style={{ textAlign: 'center' }} className="muted">{s.appeal}</p>
      {s.enabled
        ? <SupportForm paystack={keys.enabled} email={ctx.user.email || ''}
            bank={s.account_number ? { name: s.bank_name, number: s.account_number, account: s.account_name } : null} />
        : <p className="muted">Donations are not open at the moment.</p>}
      {mine.length > 0 && <>
        <div className="section-label">My gifts</div>
        <div className="list">
          {mine.map((d, i) => (
            <div className="row" key={i}>
              <div className="grow"><b>{naira(d.amount_kobo)}</b><div className="muted small">{new Date(d.created_at).toLocaleDateString('en-NG', { dateStyle: 'medium' })} &middot; {d.method === 'paystack' ? 'Card/Online' : 'Bank transfer'}</div></div>
              <span className={`badge ${['success', 'confirmed'].includes(d.status) ? '' : 'gray'}`}>{LABEL[d.status]}</span>
            </div>
          ))}
        </div>
      </>}
    </div>
  );
}
