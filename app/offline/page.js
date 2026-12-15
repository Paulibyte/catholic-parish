import Link from 'next/link';

export const dynamic = 'force-static';

export default function Offline() {
  return (
    <main className="center-screen">
      <div className="auth" style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '3rem', color: 'var(--accent)' }}>&#10013;</div>
        <h1>You are offline</h1>
        <p className="muted">This page has not been saved on your phone yet. Prayers you have opened before, or saved under <b>Me &rarr; Pray without data</b>, still work.</p>
        <div className="row-actions" style={{ justifyContent: 'center' }}>
          <Link className="btn" href="/app/prayers">My prayers</Link>
          <Link className="btn ghost" href="/app/rosary">Rosary</Link>
        </div>
      </div>
    </main>
  );
}
