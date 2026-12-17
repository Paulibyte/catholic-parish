import { redirect } from 'next/navigation';
import { getCurrent } from '@/lib/auth';
import { one } from '@/lib/db';
import { fileUrl } from '@/lib/storage';
import PostEditor from '@/components/admin/PostEditor';

export const dynamic = 'force-dynamic';
const local = (d) => (d ? new Date(new Date(d).getTime() + 3600e3).toISOString().slice(0, 16) : ''); // shown in Nigerian time

export default async function EditPost({ searchParams }) {
  const ctx = await getCurrent();
  if (!['admin', 'priest'].includes(ctx.role) && !ctx.user.is_super_admin) redirect(ctx.role === 'finance' ? '/admin/giving' : ctx.role === 'catechist' ? '/admin/chat' : ctx.role === 'shop' ? '/admin/shop' : '/app');
  const p = searchParams.id ? await one('SELECT * FROM posts WHERE id = $1 AND parish_id = $2', [Number(searchParams.id) || 0, ctx.parish.id]) : null;
  return <PostEditor initial={p ? {
    id: p.id, kind: p.kind, title: p.title, body: p.body, images: p.images.map((x) => ({ path: x, url: fileUrl(x) })), pdf_path: p.pdf_path, pdf_url: fileUrl(p.pdf_path),
    pinned: p.pinned, publish_at: local(p.publish_at), expires_at: local(p.expires_at), status: p.status, notify: p.notify, author_name: p.author_name || '', notified: Boolean(p.notified_at),
  } : { kind: 'announcement', title: '', body: '', images: [], pdf_path: null, pinned: false, publish_at: '', expires_at: '', status: 'published', notify: true, author_name: ctx.user.name }} />;
}
