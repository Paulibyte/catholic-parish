import { NextResponse } from 'next/server';
import { one, q } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { accessTo, messagesFor, postMessage } from '@/lib/chat';
import { attachment } from '../shared';

export const dynamic = 'force-dynamic';

async function load(params) {
  const { ctx, error } = await requireMember();
  if (error) return { error };
  const conv = await one('SELECT * FROM chat_conversations WHERE id = $1', [Number(params.id) || 0]);
  const side = await accessTo(ctx, conv);
  if (!side) return { error: jsonError('Not found', 404) };
  return { ctx, conv, side };
}

// New messages since ?after=<last id>. Opening the conversation marks it read.
export async function GET(req, { params }) {
  const { ctx, conv, side, error } = await load(params);
  if (error) return error;
  const after = Number(new URL(req.url).searchParams.get('after')) || 0;
  const messages = await messagesFor(conv.id, after);
  await q(`UPDATE chat_conversations SET ${side === 'member' ? 'member_read_at' : 'staff_read_at'} = now() WHERE id = $1`, [conv.id]);
  const now = await one('SELECT status, handled_by FROM chat_conversations WHERE id = $1', [conv.id]);
  return NextResponse.json({ status: now.status, messages: messages.map((m) => ({ ...m, mine: m.senderId === ctx.user.id })) });
}

export async function POST(req, { params }) {
  const { ctx, conv, side, error } = await load(params);
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  const body = String(b.body || '').trim().slice(0, 4000);
  const file = attachment(ctx, b);
  if (!body && !file) return jsonError('Write a message.');
  const recent = await one(`SELECT COUNT(*)::int AS n FROM chat_messages WHERE sender_id = $1 AND created_at > now() - interval '1 minute'`, [ctx.user.id]);
  if (recent.n >= 20) return jsonError('Please slow down a little.');
  const m = await postMessage(conv, { senderId: ctx.user.id, senderName: side === 'staff' ? ctx.user.name : ctx.user.name, fromStaff: side === 'staff', body: body || null, filePath: file?.path, fileKind: file?.kind });
  return NextResponse.json({ id: m.id });
}

// Close or reopen. Either side may close; the member reopens just by writing again.
export async function PATCH(req, { params }) {
  const { conv, side, ctx, error } = await load(params);
  if (error) return error;
  const { action } = await req.json().catch(() => ({}));
  if (!['close', 'reopen'].includes(action)) return jsonError('Unknown action.');
  if (action === 'reopen' && side !== 'staff') return jsonError('Write a message to reopen the conversation.');
  const r = await one(`UPDATE chat_conversations SET status = $2 WHERE id = $1 RETURNING status`, [conv.id, action === 'close' ? 'closed' : 'open']);
  if (action === 'close') await postMessage(conv, { senderId: null, fromStaff: true, auto: true, body: `Conversation closed by ${side === 'staff' ? ctx.user.name : 'the parishioner'}. Write again any time to reopen it.` });
  if (action === 'close') await q(`UPDATE chat_conversations SET status = 'closed', ${side === 'member' ? 'member_read_at' : 'staff_read_at'} = now() WHERE id = $1`, [conv.id]);
  return NextResponse.json(r);
}
