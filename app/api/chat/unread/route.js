import { NextResponse } from 'next/server';
import { requireMember } from '@/lib/auth';
import { memberUnread, staffUnread } from '@/lib/chat';

export const dynamic = 'force-dynamic';
export async function GET() {
  const { ctx, error } = await requireMember();
  if (error) return error;
  return NextResponse.json({ member: await memberUnread(ctx.user.id, ctx.parish.id), staff: await staffUnread(ctx.user.id, ctx.parish.id) });
}
