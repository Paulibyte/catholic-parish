import Link from 'next/link';
import { getSetting } from '@/lib/settings';
import { fileUrl } from '@/lib/storage';
import InstallApp from '@/components/InstallApp';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Get the app' };

export default async function Download() {
  const [app, diocese] = await Promise.all([getSetting('app'), getSetting('diocese')]);
  const mb = app.apk_size ? `${(app.apk_size / 1048576).toFixed(1)} MB` : '';
  return (
    <main className="shell"><div className="page">
      <div className="card hero" style={{ marginTop: 16, textAlign: 'center' }}>
        <img src="/images/icon-192.png" alt="" style={{ width: 84, height: 84, borderRadius: 20, marginBottom: 10 }} />
        <h1>Parish Connect for Android</h1>
        <p className="muted">{diocese.name ? `For parishes of the ${diocese.name}. ` : ''}Prayers, the Rosary, prayer alarms and parish services on your phone.</p>
        {app.apk_path ? (
          <>
            <a className="btn gold" href={fileUrl(app.apk_path)} download>Download the app {app.version && `(v${app.version})`}</a>
            <p className="small muted" style={{ marginTop: 8 }}>{[mb, app.updated_at && `updated ${new Date(app.updated_at).toLocaleDateString('en-NG', { dateStyle: 'medium' })}`].filter(Boolean).join(' · ')}</p>
          </>
        ) : <p>The Android app will be available here soon. Meanwhile, use this website on any phone.</p>}
      </div>
      {app.apk_path && (
        <div className="card">
          <h2>How to install</h2>
          <ol style={{ paddingLeft: 20, margin: 0 }}>
            <li>Tap <b>Download the app</b> and open the file when it finishes.</li>
            <li>If your phone asks, allow installing apps from this source (your browser or Files app), then tap <b>Install</b>.</li>
            <li>Open <b>Parish Connect</b>, sign in, and allow notifications so your prayer alarms can ring.</li>
          </ol>
          {app.notes && <><h3 style={{ marginTop: 14 }}>What&rsquo;s new</h3><p className="small" style={{ whiteSpace: 'pre-line' }}>{app.notes}</p></>}
        </div>
      )}
      <h2 style={{ marginTop: 18 }}>Or install from your browser</h2>
      <p className="small muted" style={{ marginTop: -6 }}>Works on iPhone, Android and computers. No download from a store needed.</p>
      <InstallApp />
      <p style={{ textAlign: 'center' }}><Link href="/help">How to use the app</Link> &middot; <Link href="/">Back to Parish Connect</Link></p>
    </div></main>
  );
}
