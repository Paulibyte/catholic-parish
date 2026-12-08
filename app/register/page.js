import Link from 'next/link';
import { notFound } from 'next/navigation';
import { one } from '@/lib/db';
import { brandStyle } from '@/components/brand';
import { RegisterForm } from '@/components/AuthForms';

export const dynamic = 'force-dynamic';

export default async function Register({ searchParams }) {
  const p = searchParams.parish ? await one('SELECT * FROM parishes WHERE slug = $1 AND active', [searchParams.parish]) : null;
  if (!p) notFound();
  return (
    <main className="center-screen" style={brandStyle(p)}>
      <div className="auth">
        <h1 style={{ textAlign: 'center' }}>Join {p.name}</h1>
        {p.join_requires_approval && <p className="muted small" style={{ textAlign: 'center' }}>The parish office will approve your membership.</p>}
        <div className="card"><RegisterForm parish={p.slug} /></div>
        <p className="small muted" style={{ textAlign: 'center' }}>Already registered? <Link href={`/login?parish=${p.slug}`}>Sign in</Link></p>
      </div>
    </main>
  );
}
