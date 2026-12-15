import Link from 'next/link';
import { getCurrent } from '@/lib/auth';
import { one } from '@/lib/db';
import { dayFor, validDate, todayISO, prettyDate, addDays } from '@/lib/liturgy/today';
import { readingsFor, readingBlocks } from '@/lib/liturgy/readings';
import { readerProps } from '@/lib/readerProps';
import LitBand from '@/components/LitBand';
import Reader from '@/components/Reader';

export const dynamic = 'force-dynamic';

export default async function Today({ searchParams }) {
  const ctx = await getCurrent();
  const date = validDate(searchParams.date);
  const day = dayFor(date);
  const [override, reflection, rp] = await Promise.all([
    one('SELECT note, items FROM readings_overrides WHERE parish_id = $1 AND day = $2', [ctx.parish.id, date]),
    one(`SELECT id, title, scripture, author_name, body FROM reflections WHERE parish_id = $1 AND day = $2 AND status = 'published' ORDER BY id DESC LIMIT 1`, [ctx.parish.id, date]),
    readerProps(ctx),
  ]);
  const r = readingsFor(day, override);
  const useAlt = searchParams.alt === '1' && r.alternative;
  const sets = useAlt ? r.alternative.sets : r.sets;
  const mass = Math.min(Number(searchParams.mass) || (sets.length === 4 ? 3 : 0), Math.max(0, sets.length - 1)); // Christmas: Mass during the Day by default
  const set = sets[mass];
  const lent = day.season === 'Lent' || day.season === 'Holy Week';
  const blocks = set ? set.items.flatMap((it) => readingBlocks(it, { lent })) : [];
  const q = (o) => `/app/today?${new URLSearchParams({ date, ...o })}`;

  return (
    <div className="page">
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
        <Link className="btn ghost sm" href={`/app/today?date=${addDays(date, -1)}`} aria-label="Previous day">&lsaquo;</Link>
        <div style={{ flex: 1, textAlign: 'center' }}>
          <b>{prettyDate(date)}</b>{date === todayISO() && <> <span className="badge">Today</span></>}
        </div>
        <Link className="btn ghost sm" href={`/app/today?date=${addDays(date, 1)}`} aria-label="Next day">&rsaquo;</Link>
      </div>
      <LitBand day={day} sub={`Year ${day.sundayCycle} · Weekday ${day.weekdayCycle}`} />
      <div className="chips" style={{ marginBottom: 12 }}>
        <Link className="chip" href="/app/calendar">Calendar</Link>
        {date !== todayISO() && <Link className="chip" href="/app/today">Back to today</Link>}
      </div>

      {reflection && (
        <Link href={`/app/reflections/${reflection.id}`} className="card" style={{ display: 'block', color: 'var(--ink)' }}>
          <div className="section-label" style={{ margin: '0 0 4px' }}>Reflection{reflection.author_name ? ` · ${reflection.author_name}` : ''}</div>
          <h3 style={{ marginBottom: 4 }}>{reflection.title}</h3>
          <p className="small muted" style={{ margin: 0 }}>{reflection.body.slice(0, 160)}{reflection.body.length > 160 ? '…' : ''}</p>
        </Link>
      )}

      {r.note && <p className="small muted">{r.note}</p>}
      {sets.length > 1 && (
        <div className="tabs">{sets.map((s, i) => <Link key={i} className={`chip ${i === mass ? 'on' : ''}`} href={q({ mass: i, ...(useAlt ? { alt: 1 } : {}) })}>{s.label}</Link>)}</div>
      )}
      {r.alternative && (
        <p className="small">{useAlt
          ? <>Showing the readings proper to the memorial. <Link href={q({})}>Show the weekday readings</Link></>
          : <>The memorial has its own readings, which may be used instead. <Link href={q({ alt: 1 })}>Show them</Link></>}</p>
      )}
      {blocks.length ? (
        <Reader key={`${date}-${mass}-${useAlt}`} title={set.label ? `Readings · ${set.label}` : 'Readings of the day'}
          summary={r.overridden ? 'Readings set by your parish for this day.' : 'Text: World English Bible, British Edition (public domain). At Mass, your parish uses the approved lectionary translation.'}
          blocks={blocks} latinAvailable={false} {...rp} songs={{}} />
      ) : <p className="muted">No readings found for this day.</p>}
    </div>
  );
}
