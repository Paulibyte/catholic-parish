// Parish giving: funds (Tithe, AMC, ...), payments, receipts.
// Money goes to each parish's own Paystack account / bank accounts, never to the platform.
import crypto from 'node:crypto';
import { q, one } from './db.js';
import { decrypt } from './secret.js';
import { verifyTx } from './paystack.js';
import { createNotification } from './push.js';
import { kickJobs } from './jobs.js';

export const naira = (kobo) => `₦${(Number(kobo) / 100).toLocaleString('en-NG', { minimumFractionDigits: Number(kobo) % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
export const FINANCE_ROLES = ['admin', 'finance'];
export const METHOD_LABEL = { paystack: 'Online (Paystack)', transfer: 'Bank transfer', cash: 'Cash', pos: 'POS', cheque: 'Cheque' };
export const STATUS_LABEL = { pending: 'Not completed', reported: 'Awaiting confirmation', paid: 'Received', rejected: 'Not confirmed', failed: 'Not completed' };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function periodLabel(fund, period) {
  if (!period) return '';
  if (/^\d{4}-\d{2}$/.test(period)) return `${MONTHS[Number(period.slice(5)) - 1]} ${period.slice(0, 4)}`;
  return period;
}
/** Default period for a fund in Nigerian time: '2026' for yearly, '2026-12' for monthly, null otherwise. */
export function currentPeriod(kind) {
  const n = new Date(Date.now() + 3600e3).toISOString();
  return kind === 'yearly' ? n.slice(0, 4) : kind === 'monthly' ? n.slice(0, 7) : null;
}

export async function parishPaystack(parishId) {
  const p = await one('SELECT paystack_public, paystack_secret_enc FROM parishes WHERE id = $1', [parishId]);
  const secret = p?.paystack_secret_enc ? decrypt(p.paystack_secret_enc) : null;
  return { public: p?.paystack_public || '', secret, enabled: Boolean(secret) };
}

const DEFAULT_FUNDS = [
  { name: 'Tithe', kind: 'monthly', description: 'A tenth of your income, given in thanksgiving to God.', sort: 10 },
  { name: 'AMC (Annual Contribution)', kind: 'yearly', description: 'The yearly contribution every adult member pays to the parish.', sort: 20 },
  { name: 'Thanksgiving offering', kind: 'free', description: 'Give thanks to God for His blessings.', sort: 30 },
  { name: 'Building / Projects fund', kind: 'free', description: 'Support the parish projects.', sort: 40 },
];
export async function ensureFunds(parishId) {
  const n = await one('SELECT COUNT(*)::int AS n FROM giving_funds WHERE parish_id = $1', [parishId]);
  if (n.n) return;
  for (const f of DEFAULT_FUNDS)
    await q('INSERT INTO giving_funds (parish_id, name, kind, description, sort_order) VALUES ($1,$2,$3,$4,$5)', [parishId, f.name, f.kind, f.description, f.sort]);
}

export const funds = (parishId, all = false) => q(
  `SELECT f.*, a.bank_name, a.account_number, a.account_name FROM giving_funds f
   LEFT JOIN parish_accounts a ON a.id = f.account_id AND a.active
   WHERE f.parish_id = $1 ${all ? '' : 'AND f.active'} ORDER BY f.sort_order, f.id`, [parishId]);

export const accounts = (parishId) => q('SELECT * FROM parish_accounts WHERE parish_id = $1 AND active ORDER BY id', [parishId]);

export const newReference = (prefix = 'GIV') => `${prefix}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;

async function nextReceiptNo(parishId) {
  const p = await one(`UPDATE parishes SET receipt_seq = receipt_seq + 1 WHERE id = $1 RETURNING receipt_seq, receipt_prefix, name`, [parishId]);
  const prefix = (p.receipt_prefix || p.name.replace(/catholic|parish|church|of|the|st\.?|saint/gi, ' ').trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 4) || 'RCP').toUpperCase();
  const year = new Date(Date.now() + 3600e3).getUTCFullYear();
  return `${prefix}-${year}-${String(p.receipt_seq).padStart(5, '0')}`;
}

/** Mark a gift as received: receipt number, and thank the member. Safe to call twice. */
export async function markPaid(giftId, { by = null, paidAt = null } = {}) {
  const g = await one(`UPDATE gifts SET status = 'paid', paid_at = COALESCE($2::timestamptz, now()), confirmed_by = COALESCE($3, confirmed_by)
                       WHERE id = $1 AND status <> 'paid' RETURNING *`, [giftId, paidAt, by]);
  if (!g) return one('SELECT * FROM gifts WHERE id = $1', [giftId]);
  const receipt = await nextReceiptNo(g.parish_id);
  const done = await one('UPDATE gifts SET receipt_no = $2 WHERE id = $1 RETURNING *', [g.id, receipt]);
  if (g.purpose === 'project') { const { afterProjectPaid } = await import('./projects.js'); await afterProjectPaid(done).catch((e) => console.error('[project]', e.message)); }
  else if (g.purpose === 'shop') { const { afterShopPaid } = await import('./shop.js'); await afterShopPaid(done).catch((e) => console.error('[shop]', e.message)); }
  else if (g.purpose) { const { afterBookingPaid } = await import('./bookings.js'); await afterBookingPaid(done).catch((e) => console.error('[booking]', e.message)); }
  if (g.user_id) {
    await createNotification({
      parishId: g.parish_id, userId: g.user_id, topic: 'general',
      title: `Thank you: ${naira(g.amount_kobo)} received`,
      body: `${g.fund_name}${g.note && g.purpose ? `: ${g.note.slice(0, 60)}` : ''}${g.period ? ` (${periodLabel(null, g.period)})` : ''}. Receipt ${receipt}. God bless you.`,
      url: g.purpose === 'shop' ? `/app/shop/orders/${g.purpose_id}` : g.purpose === 'project' ? `/app/projects/${g.purpose_id}` : `/app/give/receipt/${g.id}`, ref: `gift:${g.id}`,
    }).then(() => kickJobs()).catch(() => {});
  }
  return done;
}

/** Check a Paystack payment with Paystack itself (never trust the browser), then record it. */
export async function verifyGift(reference) {
  const g = await one(`SELECT * FROM gifts WHERE reference = $1 AND method = 'paystack'`, [reference]);
  if (!g) return null;
  if (g.status === 'paid') return g;
  const { secret } = await parishPaystack(g.parish_id);
  if (!secret) return g;
  const tx = await verifyTx(secret, reference);
  if (tx.status === 'success' && Number(tx.amount) === Number(g.amount_kobo) && tx.currency === 'NGN') return markPaid(g.id, { paidAt: tx.paid_at || null });
  if (['failed', 'abandoned', 'reversed'].includes(tx.status)) return (await one(`UPDATE gifts SET status = 'failed' WHERE id = $1 AND status = 'pending' RETURNING *`, [g.id])) || g;
  return g;
}

/** Has this member paid this yearly/monthly fund for the period? */
export async function paidFor(userId, fundId, period) {
  const r = await one(`SELECT COALESCE(SUM(amount_kobo), 0)::bigint AS total FROM gifts WHERE user_id = $1 AND fund_id = $2 AND period = $3 AND status = 'paid'`, [userId, fundId, period]);
  return Number(r.total);
}

/** Amount in words, for receipts: 25500 naira -> "Twenty-five thousand, five hundred naira only". */
export function amountInWords(kobo) {
  const ones = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const under1000 = (n) => {
    const h = Math.floor(n / 100), r = n % 100;
    const t = r < 20 ? ones[r] : tens[Math.floor(r / 10)] + (r % 10 ? `-${ones[r % 10]}` : '');
    return [h ? `${ones[h]} hundred` : '', h && r ? 'and' : '', t].filter(Boolean).join(' ');
  };
  const words = (n) => {
    if (n === 0) return 'zero';
    const parts = [];
    for (const [v, name] of [[1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand'], [1, '']]) {
      const c = Math.floor(n / v); n %= v;
      if (c) parts.push(`${under1000(c)}${name ? ` ${name}` : ''}`);
    }
    return parts.join(', ');
  };
  const naira = Math.floor(Number(kobo) / 100), k = Number(kobo) % 100;
  const s = `${words(naira)} naira${k ? `, ${words(k)} kobo` : ''} only`;
  return s.charAt(0).toUpperCase() + s.slice(1);
}
