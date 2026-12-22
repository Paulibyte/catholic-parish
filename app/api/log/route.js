// Phones and browsers report crashes here, so problems are visible on the platform System page.
import { one } from '@/lib/db';
import { verifySession, COOKIE } from '@/lib/session';
import { hit, clientIp } from '@/lib/ratelimit';

export const dynamic = 'force-dynamic';
export async function POST(req) {
  const lim = await hit(`clientlog:${clientIp(req)}`, 30, 3600);
  if (!lim.ok) return new Response(null, { status: 204 });
  const b = await req.json().catch(() => ({}));
  const s = await verifySession(req.cookies.get(COOKIE)?.value);
  const cut = (v, n) => (typeof v === 'string' ? v.slice(0, n) : null);
  if (!cut(b.message, 1)) return new Response(null, { status: 204 });
  await one('INSERT INTO client_errors (user_id, url, message, stack, ua) VALUES ($1,$2,$3,$4,$5)',
    [s?.uid || null, cut(b.url, 300), cut(b.message, 500), cut(b.stack, 3000), cut(req.headers.get('user-agent'), 300)]).catch(() => {});
  return new Response(null, { status: 204 });
}
