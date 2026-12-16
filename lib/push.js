// Sends phone and browser notifications.
//  - Web push (browsers, PWA): VAPID keys generated once by this server; no outside account needed.
//  - Firebase Cloud Messaging (Android app): enabled when the platform owner uploads a Firebase service account.
import crypto from 'node:crypto';
import * as webpush from 'web-push';
import { SignJWT, importPKCS8 } from 'jose';
import { q, one } from './db.js';
import { getSetting, setSetting } from './settings.js';
import { encrypt, decrypt } from './secret.js';

export async function vapidKeys() {
  const s = await getSetting('webpush');
  if (s.publicKey && s.private_enc && decrypt(s.private_enc)) return { publicKey: s.publicKey, privateKey: decrypt(s.private_enc), subject: s.subject };
  const k = webpush.generateVAPIDKeys();
  const subject = process.env.APP_URL || 'mailto:admin@example.com';
  await setSetting('webpush', { publicKey: k.publicKey, private_enc: encrypt(k.privateKey), subject });
  return { ...k, subject };
}

/** Firebase service account from the owner's settings (private key decrypted). */
export async function fcmAccount() {
  const s = await getSetting('fcm');
  if (!s.project_id || !s.private_key_enc) return null;
  const private_key = decrypt(s.private_key_enc);
  return private_key ? { ...s, private_key } : null;
}

const g = globalThis;
async function fcmAccessToken(acc) {
  if (g.__fcmTok && g.__fcmTok.exp > Date.now() + 60000 && g.__fcmTok.email === acc.client_email) return g.__fcmTok.token;
  const key = await importPKCS8(acc.private_key, 'RS256');
  const now = Math.floor(Date.now() / 1000);
  const assertion = await new SignJWT({ scope: 'https://www.googleapis.com/auth/firebase.messaging' })
    .setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
    .setIssuer(acc.client_email).setSubject(acc.client_email).setAudience(acc.token_uri)
    .setIssuedAt(now).setExpirationTime(now + 3600).sign(key);
  const r = await fetch(acc.token_uri, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error(`Firebase sign-in failed: ${j.error_description || j.error || r.status}`);
  g.__fcmTok = { token: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000, email: acc.client_email };
  return j.access_token;
}

/** Send to one device. Returns 'ok', 'gone' (remove the device) or 'error'. */
export async function sendToDevice(dev, msg, ctx) {
  try {
    if (dev.kind === 'webpush') {
      if (!ctx.vapid) return 'error';
      webpush.setVapidDetails(ctx.vapid.subject, ctx.vapid.publicKey, ctx.vapid.privateKey);
      await webpush.sendNotification({ endpoint: dev.token, keys: dev.keys }, JSON.stringify(msg), { TTL: 60 * 60 * 24 });
      return 'ok';
    }
    if (dev.kind === 'fcm') {
      if (!ctx.fcm) return 'error';
      const token = await fcmAccessToken(ctx.fcm);
      const base = process.env.FCM_API_BASE || 'https://fcm.googleapis.com';
      const r = await fetch(`${base}/v1/projects/${ctx.fcm.project_id}/messages:send`, {
        method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: {
          token: dev.token,
          notification: { title: msg.title, body: msg.body || '' },
          data: { url: msg.url || '/app' },
          android: { priority: 'high', notification: { channel_id: 'parish-news', icon: 'ic_stat_cross', color: '#6b1d2a' } },
        } }),
      });
      if (r.ok) return 'ok';
      const j = await r.json().catch(() => ({}));
      const code = j?.error?.details?.find?.((d) => d.errorCode)?.errorCode || j?.error?.status;
      return ['UNREGISTERED', 'NOT_FOUND', 'INVALID_ARGUMENT'].includes(code) || r.status === 404 ? 'gone' : 'error';
    }
  } catch (e) {
    if (e?.statusCode === 404 || e?.statusCode === 410) return 'gone';
    return 'error';
  }
  return 'error';
}

/** Push one notification to the devices of everyone it is for (respecting each member's choices;
 *  personal messages such as payment receipts always go through). */
export async function pushNotification(n) {
  const col = n.topic === 'reflection' ? 'notify_reflections' : 'notify_news';
  const devices = await q(
    `SELECT d.* FROM push_devices d
     JOIN memberships m ON m.user_id = d.user_id AND m.parish_id = d.parish_id AND m.status = 'active'
     LEFT JOIN user_prefs p ON p.user_id = d.user_id
     WHERE d.parish_id = $1 AND ($2::int IS NULL OR d.user_id = $2) AND ($2::int IS NOT NULL OR COALESCE(p.${col}, TRUE))`,
    [n.parish_id, n.user_id]
  );
  if (!devices.length) return { sent: 0, failed: 0, removed: 0 };
  const ctx = { vapid: await vapidKeys().catch(() => null), fcm: await fcmAccount() };
  const msg = { title: n.title, body: n.body || '', url: n.url || '/app', tag: n.ref || `n${n.id}` };
  let sent = 0, failed = 0, removed = 0;
  for (let i = 0; i < devices.length; i += 20) {
    const batch = devices.slice(i, i + 20);
    const results = await Promise.all(batch.map((d) => sendToDevice(d, msg, ctx)));
    for (const [k, res] of results.entries()) {
      if (res === 'ok') { sent++; await q('UPDATE push_devices SET last_ok_at = now() WHERE id = $1', [batch[k].id]); }
      else if (res === 'gone') { removed++; await q('DELETE FROM push_devices WHERE id = $1', [batch[k].id]); }
      else failed++;
    }
  }
  return { sent, failed, removed };
}

/** Record a notification for the bell (and later push). ref makes it idempotent. */
export async function createNotification({ parishId, userId = null, topic = 'news', title, body = null, url = null, ref = null }) {
  return one(
    `INSERT INTO notifications (parish_id, user_id, topic, title, body, url, ref) VALUES ($1,$2,$3,$4,$5,$6,$7)
     ON CONFLICT (ref) DO NOTHING RETURNING *`,
    [parishId, userId, topic, String(title).slice(0, 200), body ? String(body).slice(0, 400) : null, url, ref || `x:${crypto.randomUUID()}`]
  );
}
