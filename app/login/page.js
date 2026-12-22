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
        {searchParams.expired && <p className="okmsg" style={{ textAlign: 'center' }}>You were signed out (your password was changed or you signed out everywhere). Please sign in again.</p>}
        <div className="card"><LoginForm parish={p?.slug} next={searchParams.next} /></div>
        <p className="small muted" style={{ textAlign: 'center' }}>Forgot your password? Ask the parish office to reset it for you. &middot; <a href="/help">How to use the app</a></p>
        <p className="small muted" style={{ textAlign: 'center' }}>New here? <Link href={p ? `/register?parish=${p.slug}` : '/'}>Join your parish</Link></p>
      </div>
    </main>
  );
}
