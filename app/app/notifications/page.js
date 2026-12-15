import Link from 'next/link';
import { getCurrent } from '@/lib/auth';
import { listFor, markSeen } from '@/lib/notifications';
import PushToggle from '@/components/PushToggle';

export const dynamic = 'force-dynamic';
const ICON = { news: '\u{1F4E2}', reflection: '\u{1F56F}', general: '\u{1F514}' };
const ago = (d) => {
  const s = (Date.now() - new Date(d).getTime()) / 1000;
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return new Date(d).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', timeZone: 'Africa/Lagos' });
};

export default async function Notifications() {
  const ctx = await getCurrent();
  const [items] = await Promise.all([listFor(ctx)]);
  await markSeen(ctx.user.id);
  return (
    <div className="page">
      <h1>Notifications</h1>
      <PushToggle compact />
      <div className="list">
        {items.map((n) => {
          const inner = (<><span style={{ fontSize: '1.3rem' }}>{ICON[n.topic] || ICON.general}</span>
            <div className="grow"><b>{n.title}</b>{n.body && <div className="small muted">{n.body}</div>}<div className="small muted">{ago(n.created_at)}</div></div>
            {n.url && <span className="chev">&rsaquo;</span>}</>);
          return n.url ? <Link key={n.id} href={n.url}>{inner}</Link> : <div className="row" key={n.id}>{inner}</div>;
        })}
        {!items.length && <div className="row muted">No notifications yet.</div>}
      </div>
    </div>
  );
}
