import Link from 'next/link';
export default function ChatTabs({ active, canManage, unread }) {
  const tabs = [['/admin/chat', `Inbox${unread ? ` (${unread})` : ''}`], ['/admin/chat?show=closed', 'Closed'], ...(canManage ? [['/admin/chat/topics', 'Topics & who answers']] : [])];
  return <div className="tabs">{tabs.map(([h, l]) => <Link key={h} href={h} className={`chip ${h === active ? 'on' : ''}`}>{l}</Link>)}</div>;
}
