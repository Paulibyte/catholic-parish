import Link from 'next/link';
import { one } from '@/lib/db';
import { brandStyle } from '@/components/brand';
import { LoginForm } from '@/components/AuthForms';

export const dynamic = 'force-dynamic';

export default async function Login({ searchParams }) {
  const p = searchParams.parish ? await one('SELECT * FROM parishes WHERE slug = $1', [searchParams.parish]) : null;
  return (
    <main className="center-screen" style={brandStyle(p)}>
      <div className="auth">
        <div className="crest-lg">{'✝'}</div>
        <h1 style={{ textAlign: 'center' }}>Sign in</h1>
        {p && <p className="muted" style={{ textAlign: 'center' }}>{p.name}</p>}
        <div className="card"><LoginForm parish={p?.slug} next={searchParams.next} /></div>
        <p className="small muted" style={{ textAlign: 'center' }}>New here? <Link href={p ? `/register?parish=${p.slug}` : '/'}>Join your parish</Link></p>
      </div>
    </main>
  );
}
