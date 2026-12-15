import Link from 'next/link';
import { getCurrent } from '@/lib/auth';
import { getPrefs } from '@/lib/prefs';
import { listPrayers } from '@/lib/prayers';
import { greeting, isEasterSeason, todaysMysteryKey } from '@/lib/liturgy';
import { MYSTERIES } from '@/lib/content/prayers.js';
import { fileUrl } from '@/lib/storage';
import { getSetting } from '@/lib/settings';
import { dioceseProfile, initials } from '@/lib/diocese';
import AlarmPrompt from '@/components/AlarmPrompt';

export const dynamic = 'force-dynamic';

const COMING = [
  ['\u{1F4F0}', 'News & Announcements'], ['\u{1F56F}', 'Book a Mass'], ['\u{1F4B3}', 'Tithe & AMC'],
  ['\u{1F4AC}', 'Chat with Priest'], ['\u{1F6CD}', 'Parish Shop'], ['\u{1F3DB}', 'Book the Hall'],
  ['\u{1F3D7}', 'Projects & Donations'], ['\u{1F4D6}', 'Daily Readings'],
];

export default async function AppHome() {
  const { user, parish } = await getCurrent();
  const [prefs, all, diocese, support] = await Promise.all([getPrefs(user.id), listPrayers(parish.id), dioceseProfile(), getSetting('support')]);
  const heroImg = fileUrl(parish.hero_image_path) || '/images/holy-family.png';
  const marian = isEasterSeason() ? 'regina-caeli' : 'angelus';
  const mk = todaysMysteryKey();
  const favs = all.filter((p) => prefs.favourites.includes(p.key));
  const title = (k) => all.find((p) => p.key === k)?.title || k;

  return (
    <div className="page">
      <div className="hero-pic">
        <img className="bg" src={heroImg} alt="The Holy Family" />
        <div className="over">
          <div className="muted small">{greeting()},</div>
          <h1>{user.name.split(' ')[0]}</h1>
          <div className="muted small">Today we pray the {MYSTERIES[mk].label}.</div>
          <div className="row-actions">
            <Link className="btn gold" href="/app/rosary/today">Pray the Rosary</Link>
            <Link className="btn ghost" style={{ color: '#fff', borderColor: 'rgba(255,255,255,.5)' }} href={`/app/prayers/${marian}`}>{title(marian)}</Link>
          </div>
        </div>
      </div>

      <AlarmPrompt hasReminders={prefs.reminders.length > 0} />

      <div className="section-label">Pray now</div>
      <div className="list">
        <Link href={`/app/prayers/${marian}`}><span>{'\u{1F514}'}</span><div className="grow"><b>{title(marian)}</b><div className="muted small">6 am &middot; 12 noon &middot; 6 pm</div></div><span className="chev">&rsaquo;</span></Link>
        <Link href="/app/prayers/divine-mercy-chaplet"><span>{'❤'}</span><div className="grow"><b>Divine Mercy Chaplet</b><div className="muted small">3 pm, the Hour of Mercy</div></div><span className="chev">&rsaquo;</span></Link>
        <Link href="/app/prayers/before-communion"><span>{'✝'}</span><div className="grow"><b>Before &amp; after Holy Communion</b></div><span className="chev">&rsaquo;</span></Link>
        <Link href="/app/prayers/confession-guide"><span>{'\u{1F54A}'}</span><div className="grow"><b>Prepare for Confession</b></div><span className="chev">&rsaquo;</span></Link>
      </div>

      {favs.length > 0 && <>
        <div className="section-label">My favourites</div>
        <div className="list">{favs.map((p) => <Link key={p.key} href={`/app/prayers/${p.key}`}><div className="grow">{p.title}</div><span className="chev">&rsaquo;</span></Link>)}</div>
      </>}

      {(diocese.name || diocese.leaders.length > 0) && <>
        <div className="section-label">{diocese.name || 'Our Diocese'}</div>
        <Link href="/app/diocese" className="card" style={{ display: 'block', color: 'var(--ink)' }}>
          <div className="leaders-strip">
            {diocese.leaders.slice(0, 6).map((l) => (
              <div key={l.id} className="leader-mini">
                {l.photo_url ? <img className="avatar" src={l.photo_url} alt="" /> : <div className="avatar">{initials(l.name)}</div>}
                <b>{l.title}</b><div className="muted">{l.name}</div>
              </div>
            ))}
            {!diocese.leaders.length && <div className="muted small">About our diocese</div>}
          </div>
          <div className="small" style={{ color: 'var(--brand)', fontWeight: 600 }}>Meet our diocesan leaders &rsaquo;</div>
        </Link>
      </>}

      {support.enabled && (
        <Link href="/app/support" className="card support-card" style={{ display: 'block', color: 'var(--ink)' }}>
          <b>{'\u2764'} {support.title}</b>
          <div className="small muted" style={{ marginTop: 4 }}>No adverts, ever. Give freely to keep this app running and growing.</div>
          <span className="btn gold sm" style={{ marginTop: 10 }}>Donate</span>
        </Link>
      )}

      <div className="section-label">Parish services</div>
      <div className="grid2">
        {COMING.map(([i, n]) => <div key={n} className="tile soon"><div className="i">{i}</div><div className="n">{n}</div><span className="badge gray">Coming soon</span></div>)}
      </div>
    </div>
  );
}
