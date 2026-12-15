// Firebase Cloud Messaging for the Android app: upload the service-account JSON from Firebase.
import { NextResponse } from 'next/server';
import { jsonError, requireSuper } from '@/lib/auth';
import { setSetting } from '@/lib/settings';
import { encrypt } from '@/lib/secret';
import { pushNotification, createNotification } from '@/lib/push';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const { ctx, error } = await requireSuper();
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  if (b.action === 'test') {
    if (!ctx.parish) return jsonError('Open a parish first (Platform → Manage).');
    const n = await createNotification({ parishId: ctx.parish.id, userId: ctx.user.id, topic: 'general', title: 'Test notification', body: 'Notifications are working.', url: '/app/notifications', ref: `test:${Date.now()}` });
    const r = await pushNotification(n);
    return NextResponse.json(r);
  }
  if (b.action === 'remove') { await setSetting('fcm', {}); return NextResponse.json({ ok: true }); }
  let acc;
  try { acc = typeof b.json === 'string' ? JSON.parse(b.json) : b.json; } catch { return jsonError('That is not valid JSON.'); }
  if (acc?.type !== 'service_account' || !acc.project_id || !acc.client_email || !acc.private_key?.includes('PRIVATE KEY'))
    return jsonError('This is not a Firebase service account key. In Firebase: Project settings → Service accounts → Generate new private key.');
  await setSetting('fcm', { project_id: acc.project_id, client_email: acc.client_email, token_uri: acc.token_uri || 'https://oauth2.googleapis.com/token', private_key_enc: encrypt(acc.private_key) });
  return NextResponse.json({ ok: true, project_id: acc.project_id });
}
