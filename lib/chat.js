// Stage 7: private chat between a parishioner and the priests/catechists who handle a topic.
import { q, one } from './db.js';
import { createNotification } from './push.js';
import { kickJobs } from './jobs.js';

export const TOPIC_MANAGERS = ['admin', 'priest'];

const DEFAULT_TOPICS = [
  ['\u{1F54A}', 'Spiritual direction', 'Talk with a priest about your prayer life, faith or a decision.', 'Thank you for reaching out. A priest will reply as soon as he can. Please remember that confession cannot be made by chat.', ['priest']],
  ['\u{1F48D}', 'Marriage', 'Marriage preparation, marriage counselling, and wedding arrangements.', 'Thank you. A priest will reply soon. For wedding dates, you can also book the hall under Bookings.', ['priest']],
  ['\u{1F476}', 'Baptism', 'Baptism of a child or an adult: requirements, classes and dates.', 'Thank you. We will reply with the requirements and the next dates.', ['priest', 'catechist']],
  ['\u{1F4D6}', 'First Communion & Confirmation', 'Catechism classes, requirements and dates.', 'Thank you. A catechist will reply soon.', ['catechist', 'priest']],
  ['\u{1F3E5}', 'Sick call', 'A priest to visit a sick person at home or in hospital.', 'Thank you. If this is an emergency, please also phone the parish now.', ['priest']],
  ['✉', 'General enquiries', 'Any other question for the parish.', 'Thank you for your message. We will reply soon.', ['priest', 'admin']],
];

export async function ensureTopics(parishId) {
  const n = await one('SELECT COUNT(*)::int AS n FROM chat_topics WHERE parish_id = $1', [parishId]);
  if (n.n) return;
  const staff = await q(`SELECT user_id, role FROM memberships WHERE parish_id = $1 AND status = 'active' AND role IN ('priest','catechist','admin')`, [parishId]);
  for (const [i, [icon, name, description, welcome, roles]] of DEFAULT_TOPICS.entries()) {
    const t = await one('INSERT INTO chat_topics (parish_id, name, description, icon, welcome, sort_order) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id', [parishId, name, description, icon, welcome, (i + 1) * 10]);
    let who = staff.filter((s) => roles.includes(s.role));
    if (!who.length) who = staff.filter((s) => s.role === 'priest' || s.role === 'admin');
    for (const s of who) await q('INSERT INTO chat_topic_handlers (topic_id, user_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [t.id, s.user_id]);
  }
}

/** Topic ids this user answers in this parish. */
export const handledTopicIds = async (userId, parishId) =>
  (await q(`SELECT h.topic_id FROM chat_topic_handlers h JOIN chat_topics t ON t.id = h.topic_id WHERE h.user_id = $1 AND t.parish_id = $2`, [userId, parishId])).map((r) => r.topic_id);

/** Can this user see/answer the conversation? Returns 'member' | 'staff' | null. Handlers only: confidential even from other admins. */
export async function accessTo(ctx, conv) {
  if (!conv || conv.parish_id !== ctx.parish?.id) return null;
  if (conv.member_id === ctx.user.id) return 'member';
  if (conv.topic_id) {
    const h = await one('SELECT 1 FROM chat_topic_handlers WHERE topic_id = $1 AND user_id = $2', [conv.topic_id, ctx.user.id]);
    if (h) return 'staff';
  } else if (['priest'].includes(ctx.role)) return 'staff'; // topic was deleted: priests take over
  return null;
}

export async function memberUnread(userId, parishId) {
  return (await one(`SELECT COUNT(*)::int AS n FROM chat_conversations WHERE member_id = $1 AND parish_id = $2 AND last_from_staff AND last_message_at > member_read_at`, [userId, parishId])).n;
}
export async function staffUnread(userId, parishId) {
  return (await one(`SELECT COUNT(*)::int AS n FROM chat_conversations c JOIN chat_topic_handlers h ON h.topic_id = c.topic_id AND h.user_id = $1
    WHERE c.parish_id = $2 AND c.status = 'open' AND NOT c.last_from_staff AND (c.staff_read_at IS NULL OR c.last_message_at > c.staff_read_at)`, [userId, parishId])).n;
}

const preview = (m) => (m.body ? m.body.slice(0, 120) : m.file_kind === 'voice' ? '\u{1F3A4} Voice note' : m.file_kind === 'image' ? '\u{1F4F7} Photo' : '\u{1F4CE} Document');

/** Add a message and tell the other side (only when they have caught up, so a burst of messages makes one notification). */
export async function postMessage(conv, { senderId, senderName, fromStaff, body = null, filePath = null, fileKind = null, auto = false }) {
  const m = await one(`INSERT INTO chat_messages (conversation_id, sender_id, from_staff, auto, body, file_path, file_kind) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [conv.id, senderId, fromStaff, auto, body, filePath, fileKind]);
  // Automatic notes (welcome, "closed") don't count as a reply, so the conversation still shows as waiting for the priest.
  if (auto) return m;
  const prev = await one(`SELECT last_message_at, last_from_staff, member_read_at, staff_read_at, status FROM chat_conversations WHERE id = $1`, [conv.id]);
  await q(`UPDATE chat_conversations SET last_message_at = now(), last_from_staff = $2, status = CASE WHEN $2 THEN status ELSE 'open' END,
      handled_by = CASE WHEN $2 AND NOT $3 AND handled_by IS NULL THEN $4 ELSE handled_by END,
      member_read_at = CASE WHEN $2 THEN member_read_at ELSE now() END,
      staff_read_at = CASE WHEN $2 AND NOT $3 THEN now() ELSE staff_read_at END
    WHERE id = $1`, [conv.id, fromStaff, auto, senderId]);
  const otherCaughtUp = fromStaff
    ? !prev.last_from_staff || prev.member_read_at >= prev.last_message_at
    : prev.last_from_staff || !prev.staff_read_at || prev.staff_read_at >= prev.last_message_at || prev.status === 'closed';
  if (otherCaughtUp) {
    if (fromStaff) {
      await createNotification({ parishId: conv.parish_id, userId: conv.member_id, topic: 'general', title: `${senderName} replied`, body: `${conv.topic_name}: ${preview(m)}`, url: `/app/chat/${conv.id}`, ref: `chat:${m.id}` }).catch(() => {});
    } else {
      const handlers = await q('SELECT user_id FROM chat_topic_handlers WHERE topic_id = $1', [conv.topic_id]);
      for (const h of handlers) await createNotification({ parishId: conv.parish_id, userId: h.user_id, topic: 'general', title: `${conv.topic_name}: message from ${senderName}`, body: preview(m), url: `/admin/chat/${conv.id}`, ref: `chat:${m.id}:${h.user_id}` }).catch(() => {});
    }
    kickJobs();
  }
  return m;
}

export function shapeMessage(m, names = {}) {
  return { id: m.id, mine: false, fromStaff: m.from_staff, auto: m.auto, body: m.body, file: m.file_path ? `/api/files/${m.file_path}` : null, kind: m.file_kind,
    sender: m.auto ? 'Automatic reply' : names[m.sender_id] || '', at: new Date(m.created_at).toISOString() };
}
export async function messagesFor(convId, afterId = 0) {
  const rows = await q(`SELECT m.*, u.name AS sender_name FROM chat_messages m LEFT JOIN users u ON u.id = m.sender_id WHERE m.conversation_id = $1 AND m.id > $2 ORDER BY m.id LIMIT 300`, [convId, afterId]);
  return rows.map((m) => ({ ...shapeMessage(m), sender: m.auto ? 'Automatic reply' : m.sender_name || '', senderId: m.sender_id }));
}
