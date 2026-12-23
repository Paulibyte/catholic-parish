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
import SafeNative from '@/components/SafeNative';
import InstallApp from '@/components/InstallApp';
import LitBand from '@/components/LitBand';
import { one } from '@/lib/db';
import { dayFor, todayISO } from '@/lib/liturgy/today';
import { feed, KIND_LABEL } from '@/lib/posts';
import { memberUnread } from '@/lib/chat';
import { totals, shapeProject } from '@/lib/projects';
import ProjectBar from '@/components/ProjectBar';

export const dynamic = 'force-dynamic';


export default async function AppHome() {
  const { user, parish } = await getCurrent();
  const [prefs, all, diocese, support] = await Promise.all([getPrefs(user.id), listPrayers(parish.id), dioceseProfile(), getSetting('support')]);
  const heroImg = fileUrl(parish.hero_image_path) || '/images/holy-family.png';
  const today = todayISO();
  const lday = dayFor(today);
  const news = (await feed(parish.id, { limit: 3 }));
  const chatUnread = await memberUnread(user.id, parish.id);
  const fp = await one(`SELECT *, ends_on::text AS ends_on FROM projects WHERE parish_id = $1 AND status = 'active' ORDER BY sort_order, created_at DESC LIMIT 1`, [parish.id]);
  const featured = fp ? shapeProject(fp, (await totals([fp.id]))[fp.id]) : null;
  const reflection = await one(`SELECT id, title, author_name, body, audio_path IS NOT NULL AS has_audio FROM reflections
    WHERE parish_id = $1 AND day = $2 AND status = 'published' ORDER BY id DESC LIMIT 1`, [parish.id, today]);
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

      <LitBand day={lday} href="/app/today" sub="Today's readings" />
      <InstallApp variant="banner" />

      {reflection && (
        <Link href={`/app/reflections/${reflection.id}`} className="card" style={{ display: 'block', color: 'var(--ink)' }}>
          <div className="section-label" style={{ margin: '0 0 4px' }}>Today&rsquo;s reflection{reflection.author_name ? ` \u00B7 ${reflection.author_name}` : ''}{reflection.has_audio ? ' \u00B7 \u266B audio' : ''}</div>
          <h3 style={{ marginBottom: 4 }}>{reflection.title}</h3>
          <p className="small muted" style={{ margin: 0 }}>{reflection.body.slice(0, 140)}{reflection.body.length > 140 ? '\u2026' : ''}</p>
        </Link>
      )}

      {news.length > 0 && <>
        <div className="section-label" style={{ display: 'flex' }}><span style={{ flex: 1 }}>Parish news</span><Link href="/app/news" style={{ textTransform: 'none', letterSpacing: 0 }}>See all &rsaquo;</Link></div>
        <div className="list">
          {news.map((p) => (
            <Link key={p.id} href={`/app/news/${p.id}`}>
              <span>{p.pinned ? '\u{1F4CC}' : '\u{1F4E2}'}</span>
              <div className="grow"><b>{p.title}</b><div className="small muted">{KIND_LABEL[p.kind]}{p.pdf_path ? ' \u00B7 PDF' : ''}{p.images.length ? ' \u00B7 Photo' : ''}</div></div>
              <span className="chev">&rsaquo;</span>
            </Link>
          ))}
        </div>
      </>}

      <SafeNative><AlarmPrompt hasReminders={prefs.reminders.length > 0} /></SafeNative>

      <div className="grid2" style={{ marginBottom: 4 }}>
        <Link href="/app/bible" className="tile"><div className="i">{'\u{1F4D6}'}</div><div className="n">Holy Bible</div></Link>
        <Link href="/app/calendar" className="tile"><div className="i">{'\u{1F4C5}'}</div><div className="n">Church calendar</div></Link>
        <Link href="/app/today" className="tile"><div className="i">{'\u271D'}</div><div className="n">Daily readings</div></Link>
        <Link href="/app/reflections" className="tile"><div className="i">{'\u{1F56F}'}</div><div className="n">Reflections</div></Link>
      </div>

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
      {featured && <Link href={`/app/projects/${featured.id}`} className="card" style={{ display: 'block', color: 'inherit', textDecoration: 'none' }}>
        <div className="small muted">{'\u{1F3D7}'} Parish project</div>
        <b>{featured.title}</b>
        <div style={{ marginTop: 8 }}><ProjectBar p={featured} /></div>
      </Link>}
      <div className="grid2">
        <Link href="/app/chat" className="tile"><div className="i">{'\u{1F4AC}'}{chatUnread > 0 && <span className="unread-dot" style={{ marginLeft: 6, verticalAlign: 'top' }}>{chatUnread}</span>}</div><div className="n">Chat with Priest</div><div className="muted small">Private questions &amp; guidance</div></Link>
        <Link href="/app/book/mass" className="tile"><div className="i">{'\u{1F56F}'}</div><div className="n">Book a Mass</div><div className="muted small">Thanksgiving &amp; intentions</div></Link>
        <Link href="/app/book/hall" className="tile"><div className="i">{'\u{1F3DB}'}</div><div className="n">Book the Hall</div><div className="muted small">Weddings &amp; events</div></Link>
        <Link href="/app/book/prayer" className="tile"><div className="i">{'\u{1F64F}'}</div><div className="n">Prayer Request</div><div className="muted small">We pray with you</div></Link>
        <Link href="/app/shop" className="tile"><div className="i">{'\u{1F6CD}'}</div><div className="n">Parish Shop</div><div className="muted small">Bibles, rosaries &amp; more</div></Link>
        <Link href="/app/give" className="tile"><div className="i">{'\u{1F4B3}'}</div><div className="n">Tithe &amp; Giving</div><div className="muted small">Tithe, AMC, offerings &amp; receipts</div></Link>
        <Link href="/app/help" className="tile"><div className="i">{'\u2753'}</div><div className="n">Help</div><div className="muted small">How to use the app</div></Link>
        <Link href="/app/projects" className="tile"><div className="i">{'\u{1F3D7}'}</div><div className="n">Projects</div><div className="muted small">Support parish projects</div></Link>
      </div>
    </div>
  );
}
