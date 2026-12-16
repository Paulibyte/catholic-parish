import crypto from 'node:crypto';
import { one } from './db.js';
import { paystackKeys } from './settings.js';

const API = process.env.PAYSTACK_API_BASE || 'https://api.paystack.co';

async function call(path, secret, init = {}) {
  let r;
  try {
    r = await fetch(API + path, {
      ...init,
      headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json', ...(init.headers || {}) },
    });
  } catch {
    throw new Error('Could not reach Paystack. Please check your connection and try again.');
  }
  const data = await r.json().catch(() => ({}));
  if (!r.ok || !data.status) throw new Error(data.message || `Paystack error (${r.status})`);
  return data.data;
}

/** Start a payment with the given secret key (the platform's or a parish's). Returns { authorization_url, ... }. */
export async function initTx(secret, { email, amountKobo, reference, callbackUrl, metadata }) {
  if (!secret) throw new Error('Online giving is not set up yet.');
  return call('/transaction/initialize', secret, {
    method: 'POST',
    body: JSON.stringify({ email, amount: amountKobo, reference, callback_url: callbackUrl, currency: 'NGN', metadata }),
  });
}

/** Paystack's own record of a payment. */
export const verifyTx = (secret, reference) => call(`/transaction/verify/${encodeURIComponent(reference)}`, secret);

export async function initialize(args) {
  const { secret } = await paystackKeys();
  return initTx(secret, args);
}

/** Ask Paystack for the true status of a payment and record it. Never trusts the browser. */
export async function verifyAndRecord(reference) {
  const d = await one('SELECT * FROM donations WHERE reference = $1 AND method = $2', [reference, 'paystack']);
  if (!d) return null;
  if (d.status === 'success') return d;
  const { secret } = await paystackKeys();
  const tx = await verifyTx(secret, reference);
  if (tx.status === 'success' && Number(tx.amount) === Number(d.amount_kobo) && tx.currency === 'NGN') {
    return one(`UPDATE donations SET status = 'success', paid_at = COALESCE($2::timestamptz, now()) WHERE id = $1 RETURNING *`, [d.id, tx.paid_at || null]);
  }
  if (['failed', 'abandoned', 'reversed'].includes(tx.status)) {
    return one(`UPDATE donations SET status = 'failed' WHERE id = $1 AND status = 'pending' RETURNING *`, [d.id]) || d;
  }
  return d;
}

export function validSignature(rawBody, signature, secret) {
  if (!signature || !secret) return false;
  const expected = crypto.createHmac('sha512', secret).update(rawBody).digest('hex');
  const a = Buffer.from(expected), b = Buffer.from(String(signature));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function siteUrl(req) {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, '');
  const h = req.headers;
  const proto = h.get('x-forwarded-proto') || 'https';
  return `${proto.split(',')[0]}://${h.get('x-forwarded-host') || h.get('host')}`;
}

export const naira = (kobo) => `₦${(Number(kobo) / 100).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`;
