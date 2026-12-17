import { redirect } from 'next/navigation';
import { getCurrent } from './auth.js';
import { ensureTopics, handledTopicIds, TOPIC_MANAGERS } from './chat.js';

export async function chatStaffPage() {
  const ctx = await getCurrent();
  if (!['admin', 'priest', 'catechist'].includes(ctx.role)) redirect('/admin');
  await ensureTopics(ctx.parish.id);
  return { ...ctx, topicIds: await handledTopicIds(ctx.user.id, ctx.parish.id), canManage: TOPIC_MANAGERS.includes(ctx.role) };
}
