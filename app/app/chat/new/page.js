import { notFound } from 'next/navigation';
import { getCurrent } from '@/lib/auth';
import { one } from '@/lib/db';
import NewChatForm from '@/components/NewChatForm';

export const dynamic = 'force-dynamic';
export default async function NewChat({ searchParams }) {
  const { parish } = await getCurrent();
  const t = await one('SELECT id, name, description, icon FROM chat_topics WHERE id = $1 AND parish_id = $2 AND active', [Number(searchParams?.topic) || 0, parish.id]);
  if (!t) notFound();
  return (
    <div className="page">
      <h1>{t.icon} {t.name}</h1>
      {t.description && <p className="small muted" style={{ marginTop: -6 }}>{t.description}</p>}
      <NewChatForm topicId={t.id} />
    </div>
  );
}
