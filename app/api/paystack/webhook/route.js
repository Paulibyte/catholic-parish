// Paystack calls this after a payment. Set this URL in your Paystack dashboard:
//   https://YOUR-DOMAIN/api/paystack/webhook
import { NextResponse } from 'next/server';
import { paystackKeys } from '@/lib/settings';
import { validSignature, verifyAndRecord } from '@/lib/paystack';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const raw = await req.text();
  const { secret } = await paystackKeys();
  if (!validSignature(raw, req.headers.get('x-paystack-signature'), secret)) return new NextResponse('Invalid signature', { status: 401 });
  let evt;
  try { evt = JSON.parse(raw); } catch { return new NextResponse('Bad JSON', { status: 400 }); }
  if (evt.event === 'charge.success' && evt.data?.reference) {
    try { await verifyAndRecord(evt.data.reference); } catch { /* Paystack retries on non-200; record-keeping can be re-checked by the owner */ }
  }
  return NextResponse.json({ ok: true });
}
