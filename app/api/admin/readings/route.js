// Parish readings for a date: used for Nigerian proper feasts, or to paste a licensed translation.
import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { passage } from '@/lib/bible';

export const dynamic = 'force-dynamic';
const ROLES = ['admin', 'priest'];

export async function PUT(req) {
  const { ctx, error } = await requireMember({ roles: ROLES });
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.day || '')) return jsonError('Choose a date.');
  const items = (Array.isArray(b.items) ? b.items : []).slice(0, 12).map((it) => ({
    label: String(it.label || 'Reading').trim().slice(0, 80), ref: String(it.ref || '').trim().slice(0, 200), text: String(it.text || '').trim().slice(0, 20000) || undefined,
  })).filter((it) => it.ref || it.text);
  if (!items.length) return jsonError('Add at least one reading.');
  for (const it of items) if (!it.text && !passage(it.ref).some((p) => p.verses.length)) return jsonError(`Could not find the Bible text for "${it.ref}". Check the reference or paste the text.`);
  await one(`INSERT INTO readings_overrides (parish_id, day, note, items) VALUES ($1,$2,$3,$4)
             ON CONFLICT (parish_id, day) DO UPDATE SET note=$3, items=$4, updated_at=now()`,
    [ctx.parish.id, b.day, String(b.note || '').trim().slice(0, 300) || null, JSON.stringify(items)]);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req) {
  const { ctx, error } = await requireMember({ roles: ROLES });
  if (error) return error;
  const day = new URL(req.url).searchParams.get('day');
  await one('DELETE FROM readings_overrides WHERE parish_id = $1 AND day = $2', [ctx.parish.id, day]);
  return NextResponse.json({ ok: true });
}
