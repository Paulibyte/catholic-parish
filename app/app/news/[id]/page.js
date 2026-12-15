import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCurrent } from '@/lib/auth';
import { livePost, KIND_LABEL, when } from '@/lib/posts';
import { fileUrl } from '@/lib/storage';
import { readerProps } from '@/lib/readerProps';
import Reader from '@/components/Reader';
import PdfViewer from '@/components/PdfViewer';

export const dynamic = 'force-dynamic';

const linkify = (text) => text.split(/(https?:\/\/[^\s]+)/g).map((part, i) => (i % 2 ? <a key={i} href={part} target="_blank" rel="noopener noreferrer">{part}</a> : part));

export default async function Post({ params }) {
  const ctx = await getCurrent();
  const p = await livePost(ctx.parish.id, Number(params.id) || 0);
  if (!p) notFound();
  const paras = p.body.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
  const hasLinks = /https?:\/\//.test(p.body);
  return (
    <div className="page">
      <p className="small muted" style={{ margin: '0 0 4px' }}>{p.pinned && '\u{1F4CC} '}{KIND_LABEL[p.kind]} &middot; {when(p.publish_at)}{p.author_name ? ` \u00B7 ${p.author_name}` : ''}</p>
      {paras.length > 0 && !hasLinks
        ? <Reader title={p.title} blocks={paras.map((v) => ({ t: 'text', v }))} latinAvailable={false} {...await readerProps(ctx)} songs={{}} />
        : <><h1>{p.title}</h1><div className="prose">{paras.map((x, i) => <p key={i} style={{ whiteSpace: 'pre-line' }}>{linkify(x)}</p>)}</div></>}
      {p.images.map((img) => (
        <a key={img} href={fileUrl(img)} target="_blank" rel="noopener noreferrer"><img src={fileUrl(img)} alt="" style={{ width: '100%', borderRadius: 12, margin: '10px 0', display: 'block' }} /></a>
      ))}
      {p.pdf_path && <PdfViewer url={fileUrl(p.pdf_path)} />}
      <p style={{ marginTop: 16 }}><Link href="/app/news">&lsaquo; All news</Link></p>
    </div>
  );
}
