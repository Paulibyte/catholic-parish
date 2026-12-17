import Link from 'next/link';
import { q } from '@/lib/db';
import { chatStaffPage } from '@/lib/chatAdmin';
import ChatTabs from '@/components/admin/ChatTabs';

export const dynamic = 'force-dynamic';
const when = (d) => new Date(d).toLocaleString('en-NG', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Lagos' });

export default async function Inbox({ searchParams }) {
  const { parish, user, topicIds, canManage } = await chatStaffPage();
  const closed = searchParams?.show === 'closed';
  const rows = topicIds.length ? await q(`SELECT c.id, c.topic_name, c.subject, c.status, c.last_message_at, u.name AS member, u.phone, h.name AS handler, c.handled_by,
      NOT c.last_from_staff AND (c.staff_read_at IS NULL OR c.last_message_at > c.staff_read_at) AS unread, c.last_from_staff,
      lm.last, lm.sender_id AS last_sender, lu.name AS last_sender_name
    FROM chat_conversations c JOIN users u ON u.id = c.member_id LEFT JOIN users h ON h.id = c.handled_by
    LEFT JOIN LATERAL (SELECT COALESCE(m.body, CASE m.file_kind WHEN 'voice' THEN 'Voice note' WHEN 'image' THEN 'Photo' ELSE 'Document' END) AS last, m.sender_id
      FROM chat_messages m WHERE m.conversation_id = c.id AND NOT m.auto ORDER BY m.id DESC LIMIT 1) lm ON TRUE
    LEFT JOIN users lu ON lu.id = lm.sender_id
    WHERE c.parish_id = $1 AND c.topic_id = ANY($2::int[]) AND c.status = $3 ORDER BY (NOT c.last_from_staff) DESC, c.last_message_at DESC LIMIT 200`,
    [parish.id, topicIds, closed ? 'closed' : 'open']) : [];
  const unread = rows.filter((r) => r.unread).length;
  return (
    <>
      <h1>Chat</h1>
      <ChatTabs active={closed ? '/admin/chat?show=closed' : '/admin/chat'} canManage={canManage} unread={closed ? 0 : unread} />
      {!topicIds.length && <p className="muted">You are not answering any chat topic yet.{canManage ? <> Choose topics under <Link href="/admin/chat/topics">Topics &amp; who answers</Link>.</> : ' Ask the parish priest to add you to a topic.'}</p>}
      {topicIds.length > 0 && (rows.length ? (
        <div className="list">
          {rows.map((c) => (
            <Link key={c.id} href={`/admin/chat/${c.id}`}>
              <div className="grow">
                <b>{c.member}</b> <span className="small muted">{c.topic_name}</span>
                {c.subject && <div className="small"><b>{c.subject}</b></div>}
                <div className="small muted" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.last_sender === user.id ? 'You: ' : c.last_from_staff && c.last_sender_name ? `${c.last_sender_name}: ` : ''}{c.last}</div>
                <div className="small muted">{when(c.last_message_at)}{c.handler ? ` · ${c.handled_by === user.id ? 'you are answering' : `${c.handler} is answering`}` : ' · not yet answered'}</div>
              </div>
              {c.unread && <span className="unread-dot">new</span>}
              <span className="chev">&rsaquo;</span>
            </Link>
          ))}
        </div>
      ) : <p className="muted">{closed ? 'No closed conversations.' : 'No open conversations. New messages from parishioners will appear here.'}</p>)}
    </>
  );
}
