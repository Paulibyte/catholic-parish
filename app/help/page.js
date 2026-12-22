import Link from 'next/link';
import { GUIDES, SECTIONS } from '@/lib/helpContent';
import HelpGuide from '@/components/HelpGuide';
import InstallApp from '@/components/InstallApp';

export const metadata = { title: 'How to use Parish Connect' };
// Public: people can read it before joining, and the parish office can share the link.
export default function Help({ searchParams }) {
  const tabs = Object.keys(GUIDES);
  return (
    <main className="shell"><div className="page">
      <p className="small"><Link href="/">&lsaquo; Parish Connect</Link></p>
      <h1>How to use Parish Connect</h1>
      <InstallApp />
      <HelpGuide guides={GUIDES} sections={SECTIONS} tabs={tabs} initial={tabs.includes(searchParams?.for) ? searchParams.for : 'member'} />
    </div></main>
  );
}
