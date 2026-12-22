import { NextResponse } from 'next/server';
import { jsonError, requireSuper } from '@/lib/auth';
import { getSetting, setSetting } from '@/lib/settings';
import { encrypt } from '@/lib/secret';

export const dynamic = 'force-dynamic';
const str = (v, n = 300) => String(v ?? '').trim().slice(0, n);

export async function PUT(req) {
  const { error } = await requireSuper();
  if (error) return error;
  const b = await req.json().catch(() => ({}));

  if (b.section === 'diocese') {
    const cur = await getSetting('diocese');
    if (!str(b.name)) return jsonError('Enter the diocese name.');
    await setSetting('diocese', {
      ...cur, name: str(b.name), cathedral: str(b.cathedral), address: str(b.address), website: str(b.website),
      motto: str(b.motto), about: str(b.about, 3000), logo_path: b.logo_path === undefined ? cur.logo_path : b.logo_path || null,
    });
  } else if (b.section === 'support') {
    const acct = str(b.account_number, 20).replace(/\s/g, '');
    if (acct && !/^\d{10}$/.test(acct)) return jsonError('Account number should be 10 digits (NUBAN).');
    await setSetting('support', {
      enabled: b.enabled !== false, title: str(b.title, 80) || 'Support this app', appeal: str(b.appeal, 1500),
      bank_name: str(b.bank_name, 80), account_number: acct, account_name: str(b.account_name, 120),
    });
  } else if (b.section === 'paystack') {
    const cur = await getSetting('paystack');
    const pub = str(b.public_key, 200);
    const sec = str(b.secret_key, 200);
    if (pub && !/^pk_(test|live)_\w+$/.test(pub)) return jsonError('Public key should start with pk_live_ or pk_test_.');
    if (sec && !/^sk_(test|live)_\w+$/.test(sec)) return jsonError('Secret key should start with sk_live_ or sk_test_.');
    if (pub && sec && pub.split('_')[1] !== sec.split('_')[1]) return jsonError('Use both live keys or both test keys, not a mix.');
    await setSetting('paystack', {
      public_key: b.clear ? '' : pub || cur.public_key,
      // A blank secret field keeps the saved key; the saved key is never sent back to the browser.
      secret_enc: b.clear ? null : sec ? encrypt(sec) : cur.secret_enc,
    });
  } else return jsonError('Unknown settings section.');
  const { audit } = await import('@/lib/audit');
  const { getCurrent } = await import('@/lib/auth');
  await audit(await getCurrent(), `platform.${b.section}`, b.section === 'paystack' ? { cleared: Boolean(b.clear), secret_changed: Boolean(b.secret_key) } : { section: b.section }, req);
  return NextResponse.json({ ok: true });
}
