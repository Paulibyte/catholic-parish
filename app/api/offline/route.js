import { NextResponse } from 'next/server';
import { requireMember } from '@/lib/auth';
import { listPrayers } from '@/lib/prayers';
import { MYSTERY_ORDER } from '@/lib/content/prayers.js';

export const dynamic = 'force-dynamic';

// Pages to save on the phone for offline prayer.
export async function GET() {
  const { ctx, error } = await requireMember();
  if (error) return error;
  const prayers = await listPrayers(ctx.parish.id);
  const urls = ['/app', '/app/prayers', '/app/rosary', '/app/diocese', '/app/today', '/app/calendar', '/app/bible', '/app/reflections', '/app/news',
    ...MYSTERY_ORDER.map((k) => `/app/rosary/${k}`), '/app/rosary/complete',
    ...prayers.map((p) => `/app/prayers/${p.key}`)];
  return NextResponse.json({ urls });
}
