import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCurrent } from '@/lib/auth';
import { one, q } from '@/lib/db';
import { accessTo, messagesFor } from '@/lib/chat';
import ChatThread from '@/components/ChatThread';

export const dynamic = 'force-dynamic';
export default async function Conversation({ params }) {
  const ctx = await getCurrent();
  const conv = await one('SELECT c.*, u.name AS handler FROM chat_conversations c LEFT JOIN users u ON u.id = c.handled_by WHERE c.id = $1', [Number(params.id) || 0]);
  if ((await accessTo(ctx, conv)) !== 'member') notFound();
  await q('UPDATE chat_conversations SET member_read_at = now() WHERE id = $1', [conv.id]);
  const msgs = (await messagesFor(conv.id)).map((m) => ({ ...m, mine: m.senderId === ctx.user.id }));
  return (
    <div className="page">
      <Link href="/app/chat" className="small">&lsaquo; All conversations</Link>
      <h2 style={{ margin: '6px 0 0' }}>{conv.subject || conv.topic_name}</h2>
      <p className="small muted" style={{ marginTop: 2 }}>{conv.topic_name}{conv.handler ? ` · with ${conv.handler}` : ' · waiting for a reply'}</p>
      <ChatThread id={conv.id} initial={msgs} status={conv.status} otherName={conv.handler || ''} />
    </div>
  );
}
