import { one } from './db.js';
import { decrypt } from './secret.js';

export const DEFAULTS = {
  diocese: { name: '', cathedral: '', address: '', website: '', motto: '', about: '', logo_path: null },
  support: {
    enabled: true,
    title: 'Support this app',
    appeal: 'This app has no adverts. Your free-will gift helps pay for hosting, natural voices and new features for our parishes. God bless you.',
    bank_name: '', account_number: '', account_name: '',
  },
  paystack: { public_key: '', secret_enc: null },
  songs: { before: null, between: null, after: null },   // each: { path, title }
  app: { apk_path: null, apk_size: 0, version: '', notes: '', updated_at: null },
};

export async function getSetting(key) {
  const row = await one('SELECT value FROM app_settings WHERE key = $1', [key]);
  return { ...DEFAULTS[key], ...(row?.value || {}) };
}

export async function setSetting(key, value) {
  await one(
    `INSERT INTO app_settings (key, value, updated_at) VALUES ($1, $2, now())
     ON CONFLICT (key) DO UPDATE SET value = $2, updated_at = now()`,
    [key, JSON.stringify(value)]
  );
}

/** Paystack keys from the owner's settings (decrypted), falling back to environment variables. */
export async function paystackKeys() {
  const s = await getSetting('paystack');
  const secret = (s.secret_enc && decrypt(s.secret_enc)) || process.env.PAYSTACK_SECRET_KEY || '';
  const pub = s.public_key || process.env.PAYSTACK_PUBLIC_KEY || '';
  return { secret, public: pub, enabled: Boolean(secret) };
}
