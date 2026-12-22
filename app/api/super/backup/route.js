import { NextResponse } from 'next/server';
import { requireSuper, getCurrent } from '@/lib/auth';
import { runBackup } from '@/lib/backup';
import { audit } from '@/lib/audit';

export const dynamic = 'force-dynamic';
export async function POST(req) {
  const { error } = await requireSuper();
  if (error) return error;
  const r = await runBackup({ withFiles: true });
  await audit(await getCurrent(), 'platform.backup_now', { ok: r.ok }, req);
  return NextResponse.json(r, { status: r.ok ? 200 : 500 });
}
