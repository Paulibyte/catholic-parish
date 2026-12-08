import Link from 'next/link';
import { notFound } from 'next/navigation';
import { one } from '@/lib/db';
import { fileUrl } from '@/lib/storage';
import { brandStyle } from '@/components/brand';

export const dynamic = 'force-dynamic';

export default async function ParishWelcome({ params }) {
  const p = await one('SELECT * FROM parishes WHERE slug = $1 AND active', [params.slug]);
  if (!p) notFound();
  return (
    <main className="center-screen" style={brandStyle(p)}>
      <div className="auth" style={{ textAlign: 'center' }}>
        <div className="crest-lg">{p.logo_path ? <img src={fileUrl(p.logo_path)} alt="" /> : '✝'}</div>
        <h1>{p.name}</h1>
        <p className="muted">{[p.diocese, p.address].filter(Boolean).join(' · ')}</p>
        {p.motto && <p><i>{p.motto}</i></p>}
        <div style={{ display: 'grid', gap: 10, marginTop: 20 }}>
          <Link className="btn block" href={`/register?parish=${p.slug}`}>Join this parish</Link>
          <Link className="btn ghost block" href={`/login?parish=${p.slug}`}>I already have an account</Link>
        </div>
      </div>
    </main>
  );
}
