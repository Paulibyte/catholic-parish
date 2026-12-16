import { q, one } from '@/lib/db';
import { decrypt, mask } from '@/lib/secret';
import { financePage } from '@/lib/givingAdmin';
import { ensureFunds } from '@/lib/giving';
import GivingTabs from '@/components/admin/GivingTabs';
import GivingSetup from '@/components/admin/GivingSetup';

export const dynamic = 'force-dynamic';

export default async function Setup() {
  const { parish, role, user } = await financePage();
  await ensureFunds(parish.id);
  const p = await one('SELECT paystack_public, paystack_secret_enc, receipt_prefix FROM parishes WHERE id = $1', [parish.id]);
  let secret = null, broken = false;
  if (p.paystack_secret_enc) { secret = decrypt(p.paystack_secret_enc); broken = !secret; }
  const [accounts, funds] = await Promise.all([
    q('SELECT id, bank_name, account_number, account_name, note FROM parish_accounts WHERE parish_id = $1 AND active ORDER BY id', [parish.id]),
    q('SELECT id, name, kind, amount_kobo, description, account_id, active, sort_order FROM giving_funds WHERE parish_id = $1 ORDER BY sort_order, id', [parish.id]),
  ]);
  return (
    <>
      <h1>Giving setup</h1>
      <GivingTabs active="/admin/giving/setup" />
      <GivingSetup
        canKeys={role === 'admin' || user.is_super_admin}
        parishId={parish.id}
        paystack={{ public_key: p.paystack_public || '', mode: secret ? (secret.startsWith('sk_live') ? 'live' : 'test') : null, secret_masked: secret ? mask(secret) : null, broken }}
        receiptPrefix={p.receipt_prefix || ''}
        accounts={accounts}
        funds={funds.map((f) => ({ ...f, amount: f.amount_kobo ? Number(f.amount_kobo) / 100 : '' }))}
      />
    </>
  );
}
