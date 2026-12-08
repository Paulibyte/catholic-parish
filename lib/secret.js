// Encrypts secrets (e.g. the Paystack secret key) at rest using a key derived from SESSION_SECRET.
// If SESSION_SECRET changes, re-enter the Paystack keys.
import crypto from 'node:crypto';

const key = () => crypto.createHash('sha256').update(`paystack|${process.env.SESSION_SECRET || 'dev-only-secret-change-me'}`).digest();

export function encrypt(text) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const enc = Buffer.concat([c.update(text, 'utf8'), c.final()]);
  return [iv, c.getAuthTag(), enc].map((b) => b.toString('base64')).join('.');
}

export function decrypt(payload) {
  try {
    const [iv, tag, enc] = payload.split('.').map((s) => Buffer.from(s, 'base64'));
    const d = crypto.createDecipheriv('aes-256-gcm', key(), iv);
    d.setAuthTag(tag);
    return Buffer.concat([d.update(enc), d.final()]).toString('utf8');
  } catch {
    return null;
  }
}

export const mask = (s) => (s ? `${s.slice(0, 8)}…${s.slice(-4)}` : '');
