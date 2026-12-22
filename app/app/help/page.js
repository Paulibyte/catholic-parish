import Link from 'next/link';
import { getCurrent } from '@/lib/auth';
import { GUIDES, SECTIONS } from '@/lib/helpContent';
import HelpGuide from '@/components/HelpGuide';

export const dynamic = 'force-dynamic';
export default async function AppHelp() {
  const { role, parish } = await getCurrent();
  const staff = role && role !== 'member';
  return (
    <div className="page">
      <h1>Help &amp; guide</h1>
      <HelpGuide guides={GUIDES} sections={SECTIONS} tabs={['member']} />
      {staff && <p><Link className="btn ghost sm" href="/admin/help">Guide for parish staff &rsaquo;</Link></p>}
      <p className="small muted">Still stuck? {parish?.phone ? <>Call the parish office on <a href={`tel:${parish.phone}`}>{parish.phone}</a>, or use </> : 'Use '}<Link href="/app/chat">Chat with Priest</Link> &rarr; General enquiries.</p>
    </div>
  );
}
