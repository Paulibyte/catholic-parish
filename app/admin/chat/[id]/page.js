import Link from 'next/link';
import { notFound } from 'next/navigation';
import { one, q } from '@/lib/db';
import { accessTo, messagesFor } from '@/lib/chat';
import { chatStaffPage } from '@/lib/chatAdmin';
import ChatThread from '@/components/ChatThread';
import StaffChatActions from '@/components/admin/StaffChatActions';

export const dynamic = 'force-dynamic';
export default async function StaffConversation({ params }) {
  const ctx = await chatStaffPage();
  const conv = await one('SELECT c.*, u.name AS member, u.phone, u.email, h.name AS handler FROM chat_conversations c JOIN users u ON u.id = c.member_id LEFT JOIN users h ON h.id = c.handled_by WHERE c.id = $1', [Number(params.id) || 0]);
  if ((await accessTo(ctx, conv)) !== 'staff') notFound();
  await q('UPDATE chat_conversations SET staff_read_at = now() WHERE id = $1', [conv.id]);
  const msgs = (await messagesFor(conv.id)).map((m) => ({ ...m, mine: m.senderId === ctx.user.id }));
  return (
    <div style={{ maxWidth: 720 }}>
      <Link href="/admin/chat" className="small">&lsaquo; Inbox</Link>
      <h2 style={{ margin: '6px 0 0' }}>{conv.member}</h2>
      <p className="small muted" style={{ marginTop: 2 }}>
        {conv.topic_name}{conv.subject ? ` · ${conv.subject}` : ''}{conv.phone ? <> &middot; <a href={`tel:${conv.phone}`}>{conv.phone}</a></> : null}
        {conv.handler && conv.handled_by !== ctx.user.id ? ` · ${conv.handler} is answering` : ''}
      </p>
      {conv.status === 'closed' && <StaffChatActions id={conv.id} />}
      <ChatThread id={conv.id} initial={msgs} status={conv.status} staff otherName={conv.member} />
    </div>
  );
}
