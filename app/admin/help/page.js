import { getCurrent } from '@/lib/auth';
import { GUIDES, SECTIONS } from '@/lib/helpContent';
import HelpGuide from '@/components/HelpGuide';

export const dynamic = 'force-dynamic';
const STAFF = ['admin', 'priest', 'finance', 'shop', 'catechist'];
export default async function StaffHelp() {
  const { role, user } = await getCurrent();
  // your own role first, then the rest (staff often cover for each other)
  const mine = STAFF.includes(role) ? role : 'admin';
  const tabs = [mine, ...STAFF.filter((r) => r !== mine), 'member'];
  return (
    <>
      <h1>Staff guide</h1>
      <HelpGuide guides={GUIDES} sections={SECTIONS} tabs={tabs} initial={mine} />
      {user.is_super_admin && <p className="small muted">Platform owner: server running, backups and restoring are in <b>RUNBOOK.md</b> in the project folder.</p>}
    </>
  );
}
