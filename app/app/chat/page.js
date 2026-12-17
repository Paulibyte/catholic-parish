import Link from 'next/link';
import { getCurrent } from '@/lib/auth';
import { q } from '@/lib/db';
import { ensureTopics } from '@/lib/chat';

export const dynamic = 'force-dynamic';
const when = (d) => new Date(d).toLocaleString('en-NG', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Lagos' });

export default async function Chat() {
  const { user, parish } = await getCurrent();
  await ensureTopics(parish.id);
  const topics = await q(`SELECT t.id, t.name, t.description, t.icon FROM chat_topics t WHERE t.parish_id = $1 AND t.active
    AND EXISTS (SELECT 1 FROM chat_topic_handlers h WHERE h.topic_id = t.id) ORDER BY t.sort_order, t.id`, [parish.id]);
  const convs = await q(`SELECT c.id, c.topic_name, c.subject, c.status, c.last_message_at, c.last_from_staff AND c.last_message_at > c.member_read_at AS unread, u.name AS handler,
      (SELECT COALESCE(m.body, CASE m.file_kind WHEN 'voice' THEN 'Voice note' WHEN 'image' THEN 'Photo' ELSE 'Document' END) FROM chat_messages m WHERE m.conversation_id = c.id ORDER BY m.id DESC LIMIT 1) AS last
    FROM chat_conversations c LEFT JOIN users u ON u.id = c.handled_by WHERE c.member_id = $1 AND c.parish_id = $2 ORDER BY c.last_message_at DESC LIMIT 50`, [user.id, parish.id]);
  return (
    <div className="page">
      <h1>Chat with the parish</h1>
      <p className="small muted" style={{ marginTop: -6 }}>Private messages with the priests and catechists. Only those who handle the topic can read them. Confession cannot be made by chat.{parish.phone ? <> For emergencies, call <a href={`tel:${parish.phone}`}>{parish.phone}</a>.</> : null}</p>
      {convs.length > 0 && <>
        <div className="section-label">My conversations</div>
        <div className="list">
          {convs.map((c) => (
            <Link key={c.id} href={`/app/chat/${c.id}`}>
              <div className="grow">
                <b>{c.subject || c.topic_name}</b> {c.subject && <span className="small muted">{c.topic_name}</span>}
                <div className="small muted" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.last}</div>
                <div className="small muted">{when(c.last_message_at)}{c.handler ? ` · ${c.handler}` : ''}{c.status === 'closed' ? ' · closed' : ''}</div>
              </div>
              {c.unread && <span className="unread-dot">new</span>}
              <span className="chev">&rsaquo;</span>
            </Link>
          ))}
        </div>
      </>}
      <div className="section-label">Start a conversation</div>
      {topics.length ? <div className="list">
        {topics.map((t) => (
          <Link key={t.id} href={`/app/chat/new?topic=${t.id}`}>
            <span style={{ fontSize: 24, width: 30, textAlign: 'center' }}>{t.icon || '\u{1F4AC}'}</span>
            <div className="grow"><b>{t.name}</b>{t.description && <div className="small muted">{t.description}</div>}</div>
            <span className="chev">&rsaquo;</span>
          </Link>
        ))}
      </div> : <p className="muted">Chat is not set up for this parish yet.</p>}
    </div>
  );
}
