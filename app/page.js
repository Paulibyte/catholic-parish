import Link from 'next/link';
import InstallApp from '@/components/InstallApp';
import { redirect } from 'next/navigation';
import { q } from '@/lib/db';
import { getCurrent } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const ctx = await getCurrent();
  if (ctx?.parish) redirect('/app');
  if (ctx?.user?.is_super_admin) redirect('/super');
  const parishes = await q('SELECT slug, name, diocese, address FROM parishes WHERE active ORDER BY name');
  return (
    <main className="shell"><div className="page">
      <div className="card hero" style={{ marginTop: 20 }}>
        <h1>Parish Connect</h1>
        <p className="muted">Prayers, the Holy Rosary, parish news and services in one app.</p>
        <Link className="btn gold" href="/login">Sign in</Link>
      </div>
      <div className="section-label">Find your parish</div>
      <div className="list">
        {parishes.map((p) => (
          <Link key={p.slug} href={`/p/${p.slug}`}>
            <div className="grow"><b>{p.name}</b><div className="muted small">{[p.diocese, p.address].filter(Boolean).join(' · ')}</div></div>
            <span className="chev">&rsaquo;</span>
          </Link>
        ))}
        {!parishes.length && <div className="row muted">No parishes yet.</div>}
      </div>
      <div style={{ marginTop: 16 }}><InstallApp /></div>
      <p style={{ textAlign: 'center' }}><Link href="/help">How to use the app</Link> &middot; <Link href="/download">Get the app</Link></p>
    </div></main>
  );
}
