import { NextResponse } from 'next/server';
import { one, q } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { TOPIC_MANAGERS } from '@/lib/chat';

import { audit } from '@/lib/audit';

export const dynamic = 'force-dynamic';
// Priests and the Parish Admin set the topics and who answers each one.
export async function POST(req) {
  const { ctx, error } = await requireMember({ roles: TOPIC_MANAGERS });
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  const name = String(b.name || '').trim().slice(0, 80);
  if (!name) return jsonError('Give the topic a name.');
  const handlers = Array.isArray(b.handlers) ? b.handlers.map(Number).filter(Boolean) : [];
  const valid = handlers.length ? await q(`SELECT user_id FROM memberships WHERE parish_id = $1 AND status = 'active' AND role IN ('priest','catechist','admin') AND user_id = ANY($2::int[])`, [ctx.parish.id, handlers]) : [];
  if (!valid.length) return jsonError('Choose at least one priest or catechist to answer this topic.');
  const vals = [name, String(b.description || '').trim().slice(0, 300) || null, String(b.icon || '').trim().slice(0, 8) || null, String(b.welcome || '').trim().slice(0, 600) || null, b.active !== false, Number(b.sort_order) || 100];
  const t = b.id
    ? await one('UPDATE chat_topics SET name=$1, description=$2, icon=$3, welcome=$4, active=$5, sort_order=$6 WHERE id=$7 AND parish_id=$8 RETURNING id', [...vals, b.id, ctx.parish.id])
    : await one('INSERT INTO chat_topics (name, description, icon, welcome, active, sort_order, parish_id) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id', [...vals, ctx.parish.id]);
  if (!t) return jsonError('Not found', 404);
  await q('DELETE FROM chat_topic_handlers WHERE topic_id = $1', [t.id]);
  for (const v of valid) await q('INSERT INTO chat_topic_handlers (topic_id, user_id) VALUES ($1,$2)', [t.id, v.user_id]);
  await audit(ctx, 'chat.topic_saved', { topic: t.id, name, handlers: valid.map((v) => v.user_id) }, req);
  return NextResponse.json(t);
}
