import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { postMessage } from '@/lib/chat';
import { attachment } from '../shared';

export const dynamic = 'force-dynamic';
export async function POST(req) {
  const { ctx, error } = await requireMember();
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  const topic = await one('SELECT * FROM chat_topics WHERE id = $1 AND parish_id = $2 AND active', [Number(b.topic_id) || 0, ctx.parish.id]);
  if (!topic) return jsonError('Choose a topic.');
  const handlers = await one('SELECT COUNT(*)::int AS n FROM chat_topic_handlers WHERE topic_id = $1', [topic.id]);
  if (!handlers.n) return jsonError('No one is answering this topic yet. Please choose another topic or contact the parish office.');
  const body = String(b.body || '').trim().slice(0, 4000);
  const file = attachment(ctx, b);
  if (!body && !file) return jsonError('Write your message.');
  const recent = await one(`SELECT COUNT(*)::int AS n FROM chat_conversations WHERE member_id = $1 AND created_at > now() - interval '1 day'`, [ctx.user.id]);
  if (recent.n >= 10) return jsonError('You have started many conversations today. Please continue in an existing one.');
  const conv = await one(`INSERT INTO chat_conversations (parish_id, topic_id, topic_name, member_id, subject) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [ctx.parish.id, topic.id, topic.name, ctx.user.id, String(b.subject || '').trim().slice(0, 120) || null]);
  await postMessage(conv, { senderId: ctx.user.id, senderName: ctx.user.name, fromStaff: false, body: body || null, filePath: file?.path, fileKind: file?.kind });
  if (topic.welcome) await postMessage(conv, { senderId: null, fromStaff: true, auto: true, body: topic.welcome });
  return NextResponse.json({ id: conv.id });
}
