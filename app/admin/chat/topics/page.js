import { redirect } from 'next/navigation';
import { q } from '@/lib/db';
import { chatStaffPage } from '@/lib/chatAdmin';
import { ROLE_LABELS } from '@/lib/auth';
import ChatTabs from '@/components/admin/ChatTabs';
import TopicEditor from '@/components/admin/TopicEditor';

export const dynamic = 'force-dynamic';
export default async function Topics() {
  const { parish, canManage } = await chatStaffPage();
  if (!canManage) redirect('/admin/chat');
  const topics = await q(`SELECT t.*, COALESCE(array_agg(h.user_id) FILTER (WHERE h.user_id IS NOT NULL), '{}') AS handlers,
      (SELECT COUNT(*)::int FROM chat_conversations c WHERE c.topic_id = t.id AND c.status = 'open') AS open
    FROM chat_topics t LEFT JOIN chat_topic_handlers h ON h.topic_id = t.id WHERE t.parish_id = $1 GROUP BY t.id ORDER BY t.sort_order, t.id`, [parish.id]);
  const staff = await q(`SELECT u.id, u.name, m.role FROM memberships m JOIN users u ON u.id = m.user_id WHERE m.parish_id = $1 AND m.status = 'active' AND m.role IN ('priest','catechist','admin') ORDER BY m.role DESC, u.name`, [parish.id]);
  return (
    <>
      <h1>Chat</h1>
      <ChatTabs active="/admin/chat/topics" canManage />
      <p className="small muted">Members choose a topic when they start a conversation. Only the people you tick under a topic can read and answer its conversations. To add a catechist, give them the Catechist role under Members first.</p>
      <TopicEditor topics={topics.map((t) => ({ id: t.id, name: t.name, description: t.description || '', icon: t.icon || '', welcome: t.welcome || '', active: t.active, sort_order: t.sort_order, handlers: t.handlers, open: t.open }))}
        staff={staff.map((s) => ({ id: s.id, name: s.name, role: ROLE_LABELS[s.role] }))} />
    </>
  );
}
