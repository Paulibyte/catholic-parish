// Edge-safe session helpers (used by middleware and server code).
import { SignJWT, jwtVerify } from 'jose';

export const COOKIE = 'pc_session';
const key = () => {
  const secret = process.env.SESSION_SECRET;
  if (!secret || /CHANGE_ME/.test(secret)) {
    // Never sign sessions with a known default on a live server.
    if (process.env.NODE_ENV === 'production') throw new Error('SESSION_SECRET is not set in .env.local (use: openssl rand -hex 32).');
    return new TextEncoder().encode('dev-only-secret-change-me');
  }
  if (secret.length < 32 && !globalThis.__pcWarned) { globalThis.__pcWarned = true; console.warn('[security] SESSION_SECRET is short; use openssl rand -hex 32.'); }
  return new TextEncoder().encode(secret);
};

export async function signSession(payload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('60d')
    .sign(key());
}

export async function verifySession(token) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    return payload;
  } catch {
    return null;
  }
}
