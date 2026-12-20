// Start a payment for a booking (Mass stipend or hall fee), reusing the gifts table.
import { one } from './db.js';
import { initTx, siteUrl } from './paystack.js';
import { parishPaystack, newReference } from './giving.js';

export class PayError extends Error {}

/** Payment details members see: the account chosen for that kind (or an account id), else the main account. */
export async function payInfo(parish, kind) {
  const s = parish.booking_settings || {};
  const id = typeof kind === 'number' ? kind : kind === 'main' ? null : kind === 'hall' ? s.hall_account_id : kind === 'shop' ? (parish.shop_settings || {}).account_id : s.mass_account_id;
  const acc = (id && await one('SELECT * FROM parish_accounts WHERE id = $1 AND parish_id = $2 AND active', [id, parish.id]))
    || await one('SELECT * FROM parish_accounts WHERE parish_id = $1 AND active ORDER BY id LIMIT 1', [parish.id]);
  const ps = await parishPaystack(parish.id);
  return { paystack: ps.enabled, account: acc ? { name: acc.bank_name, number: acc.account_number, account: acc.account_name } : null };
}

export async function startPayment(req, ctx, { purpose, purposeId, fundName, amountKobo, method, email, proofPath, note, callbackPath = '/app/book/done' }) {
  const base = [ctx.parish.id, ctx.user.id, fundName, amountKobo, purpose, purposeId, ctx.user.name, ctx.user.phone || null, String(note || '').trim().slice(0, 300) || null];
  if (method === 'transfer') {
    const proof = typeof proofPath === 'string' && proofPath.startsWith(`parish-${ctx.parish.id}/proof/`) ? proofPath : null;
    if (!proof && !base[8]) throw new PayError('Upload a photo of the transfer slip, or type the sender name / reference.');
    const g = await one(`INSERT INTO gifts (parish_id, user_id, fund_name, amount_kobo, purpose, purpose_id, donor_name, donor_phone, note, method, status, reference, proof_path)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'transfer','reported',$10,$11) RETURNING id`, [...base, newReference('TRF'), proof]);
    return { reported: true, giftId: g.id };
  }
  const { secret } = await parishPaystack(ctx.parish.id);
  if (!secret) throw new PayError('Online payment is not set up for this parish. Please use bank transfer.');
  const mail = String(email || ctx.user.email || '').trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(mail)) throw new PayError('Paystack needs an email address for your receipt.');
  const reference = newReference('PSK');
  const g = await one(`INSERT INTO gifts (parish_id, user_id, fund_name, amount_kobo, purpose, purpose_id, donor_name, donor_phone, note, method, status, reference)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'paystack','pending',$10) RETURNING id`, [...base, reference]);
  try {
    const tx = await initTx(secret, { email: mail, amountKobo, reference, callbackUrl: `${siteUrl(req)}${callbackPath}`,
      metadata: { parish: ctx.parish.name, purpose, booking: purposeId, member: ctx.user.name, gift_id: g.id } });
    return { url: tx.authorization_url, giftId: g.id };
  } catch (e) {
    await one(`UPDATE gifts SET status = 'failed' WHERE id = $1`, [g.id]);
    throw new PayError(e.message);
  }
}
