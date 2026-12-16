// Paystack webhook for one parish. In that parish's Paystack dashboard set the Webhook URL to:
//   https://YOUR-DOMAIN/api/paystack/parish/<parish id>
import { NextResponse } from 'next/server';
import { validSignature } from '@/lib/paystack';
import { parishPaystack, verifyGift } from '@/lib/giving';

export const dynamic = 'force-dynamic';

export async function POST(req, { params }) {
  const raw = await req.text();
  const { secret } = await parishPaystack(Number(params.id) || 0);
  if (!validSignature(raw, req.headers.get('x-paystack-signature'), secret)) return new NextResponse('Invalid signature', { status: 401 });
  let evt;
  try { evt = JSON.parse(raw); } catch { return new NextResponse('Bad JSON', { status: 400 }); }
  if (evt.event === 'charge.success' && evt.data?.reference) { try { await verifyGift(evt.data.reference); } catch {} }
  return NextResponse.json({ ok: true });
}
