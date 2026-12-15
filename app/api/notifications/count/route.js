import { NextResponse } from 'next/server';
import { getCurrent } from '@/lib/auth';
import { unreadCount } from '@/lib/notifications';

export const dynamic = 'force-dynamic';
export async function GET() {
  const ctx = await getCurrent();
  if (!ctx?.parish || ctx.status !== 'active') return NextResponse.json({ n: 0 });
  return NextResponse.json({ n: await unreadCount(ctx) });
}
