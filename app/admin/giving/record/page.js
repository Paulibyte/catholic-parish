import { financePage } from '@/lib/givingAdmin';
import { ensureFunds, funds as listFunds, currentPeriod } from '@/lib/giving';
import GivingTabs from '@/components/admin/GivingTabs';
import RecordPayment from '@/components/admin/RecordPayment';

export const dynamic = 'force-dynamic';

export default async function Record() {
  const { parish } = await financePage();
  await ensureFunds(parish.id);
  const funds = await listFunds(parish.id, true);
  return (
    <>
      <h1>Record a payment</h1>
      <GivingTabs active="/admin/giving/record" />
      <p className="small muted">For tithe, AMC or offerings paid at the parish office in cash, POS or cheque. The member gets a receipt in their app.</p>
      <RecordPayment funds={funds.map((f) => ({ id: f.id, name: f.name, kind: f.kind, amount: f.amount_kobo ? Number(f.amount_kobo) / 100 : null }))}
        month={currentPeriod('monthly')} today={new Date(Date.now() + 3600e3).toISOString().slice(0, 10)} />
    </>
  );
}
