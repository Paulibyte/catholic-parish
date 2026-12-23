import Link from 'next/link';
import { getCurrent, ROLE_LABELS } from '@/lib/auth';
import { q } from '@/lib/db';
import { getPrefs } from '@/lib/prefs';
import { listPrayers } from '@/lib/prayers';
import { LATIN_VOICES, ttsEnabled, parishVoices, memberVoice } from '@/lib/voices';
import PrefsForm from '@/components/PrefsForm';
import LogoutButton from '@/components/LogoutButton';
import AccountSecurity from '@/components/AccountSecurity';
import InstallApp from '@/components/InstallApp';
import SwitchParish from '@/components/SwitchParish';
import { getSetting } from '@/lib/settings';
import { parishSongs } from '@/lib/songs';

export const dynamic = 'force-dynamic';

export default async function Me() {
  const ctx = await getCurrent();
  const [prefs, prayers, parishes, appInfo] = await Promise.all([
    getPrefs(ctx.user.id),
    listPrayers(ctx.parish.id),
    q(`SELECT p.id, p.name FROM memberships m JOIN parishes p ON p.id = m.parish_id WHERE m.user_id = $1 AND p.active ORDER BY p.name`, [ctx.user.id]),
    getSetting('app'),
  ]);
  const songs = await parishSongs(ctx.parish);
  return (
    <div className="page">
      <div className="card">
        <h2 style={{ marginBottom: 2 }}>{ctx.user.name}</h2>
        <div className="muted small">{[ctx.user.phone, ctx.user.email].filter(Boolean).join(' · ')}</div>
        <div className="small" style={{ marginTop: 6 }}><span className="badge">{ROLE_LABELS[ctx.role]}</span> {ctx.parish.name}</div>
      </div>
      <div className="list">
        <Link href="/app/book/mine"><span>{'\u{1F4CB}'}</span><div className="grow">My bookings</div><span className="chev">&rsaquo;</span></Link>
        <Link href="/app/shop/orders"><span>{'\u{1F6CD}'}</span><div className="grow">My shop orders</div><span className="chev">&rsaquo;</span></Link>
        <Link href="/app/help"><span>{'\u2753'}</span><div className="grow">Help &amp; user guide</div><span className="chev">&rsaquo;</span></Link>
        <Link href="/app/give"><span>{'\u{1F4B3}'}</span><div className="grow">My giving &amp; receipts</div><span className="chev">&rsaquo;</span></Link>
      </div>
      <InstallApp apk={Boolean(appInfo.apk_path)} />
      <PrefsForm initial={{ ...prefs, voice: prefs.voice ? memberVoice(prefs.voice, ctx.parish) : prefs.voice }} voices={parishVoices(ctx.parish).voices.map(({ id, label, accent, gender, desc }) => ({ id, label, desc: `${accent} ${gender}, ${desc.toLowerCase()}` }))} latinVoices={LATIN_VOICES} ttsOn={ttsEnabled()} defaultVoice={parishVoices(ctx.parish).defaultVoice}
        prayers={prayers.map((p) => ({ key: p.key, title: p.title }))} songs={{ any: Boolean(songs.before || songs.after || songs.between), between: Boolean(songs.between) }} apkAvailable={Boolean(appInfo.apk_path)} />
      {parishes.length > 1 && <SwitchParish parishes={parishes} current={ctx.parish.id} />}
      <AccountSecurity />
      <div style={{ marginTop: 20 }}><LogoutButton className="btn danger block" /></div>
    </div>
  );
}
